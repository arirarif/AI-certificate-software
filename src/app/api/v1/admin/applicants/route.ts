import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, serverError } from "@/lib/api";

// GET /api/v1/admin/applicants
// List all R005 (applicant) users, paginated + searchable
// Query: ?page=1&limit=20&q=search&status=active
export async function GET(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const { searchParams } = req.nextUrl;
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "20")));
    const q = searchParams.get("q")?.trim() ?? "";
    const status = searchParams.get("status")?.trim() ?? "";
    const skip = (page - 1) * limit;

    const applicantRole = await db.role.findFirst({
      where: { code: "R005" },
      select: { id: true },
    });
    if (!applicantRole) return ok({ applicants: [], pagination: { page, limit, total: 0, totalPages: 0 } });

    const where: object = {
      roleId: applicantRole.id,
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { userId: { contains: q, mode: "insensitive" } },
              { registration: { name: { contains: q, mode: "insensitive" } } },
              { registration: { email: { contains: q, mode: "insensitive" } } },
              { registration: { bin: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const [total, applicants] = await Promise.all([
      db.login.count({ where }),
      db.login.findMany({
        where,
        orderBy: { createdOn: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          userId: true,
          status: true,
          createdOn: true,
          registration: {
            select: {
              id: true,
              name: true,
              email: true,
              mobileNumber: true,
              designation: true,
              applicantType: true,
              bin: true,
              identNo: true,
              status: true,
            },
          },
        },
      }),
    ]);

    return ok({
      applicants,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (e) {
    console.error("[GET /api/v1/admin/applicants]", e);
    return serverError();
  }
}
