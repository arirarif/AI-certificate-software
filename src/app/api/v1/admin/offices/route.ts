import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, serverError, created } from "@/lib/api";
import { z } from "zod";

// GET /api/v1/admin/offices
// Query: ?page=1&limit=50&q=search&status=Active&flat=true
// flat=true returns flat list; by default returns flat with parent name included
export async function GET(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R003", "R004"]);
    if ("status" in session) return session;

    const { searchParams } = req.nextUrl;
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get("limit") ?? "50")));
    const q = searchParams.get("q")?.trim() ?? "";
    const status = searchParams.get("status")?.trim() ?? "";
    const skip = (page - 1) * limit;

    const where: object = {
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { code: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, offices] = await Promise.all([
      db.office.count({ where }),
      db.office.findMany({
        where,
        orderBy: { name: "asc" },
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          code: true,
          type: true,
          emailAddress: true,
          parentId: true,
          status: true,
          createdOn: true,
          parent: { select: { id: true, name: true } },
          _count: { select: { children: true } },
        },
      }),
    ]);

    return ok({
      offices,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (e) {
    console.error("[GET /api/v1/admin/offices]", e);
    return serverError();
  }
}

const CreateOfficeSchema = z.object({
  name: z.string().min(2, "name required"),
  code: z.string().min(1, "code required").max(50).optional(),
  type: z.string().optional(),
  emailAddress: z.string().email().optional().or(z.literal("")),
  parentId: z.string().uuid().optional().nullable(),
});

// POST /api/v1/admin/offices
export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const body = await req.json().catch(() => null);
    const parsed = CreateOfficeSchema.safeParse(body);
    if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Invalid input");

    const { name, code, type, emailAddress, parentId } = parsed.data;

    if (code) {
      const existing = await db.office.findUnique({ where: { code } });
      if (existing) return badRequest("Office code already in use");
    }

    if (parentId) {
      const parent = await db.office.findUnique({ where: { id: parentId } });
      if (!parent) return badRequest("Parent office not found");
    }

    const office = await db.office.create({
      data: {
        name,
        code: code ?? null,
        type: type ?? null,
        emailAddress: emailAddress || null,
        parentId: parentId ?? null,
        status: "Active",
        createdBy: session.userId,
      },
      select: { id: true, name: true, code: true, type: true, status: true },
    });

    await db.activityLog.create({
      data: {
        description: `Office '${name}' created by ${session.userId}`,
        referenceId: office.id,
        referenceName: "office",
        createdBy: session.userId,
      },
    });

    return created(office, "Office created successfully");
  } catch (e) {
    console.error("[POST /api/v1/admin/offices]", e);
    return serverError();
  }
}
