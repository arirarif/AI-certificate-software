import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, serverError } from "@/lib/api";
import bcrypt from "bcryptjs";
import { z } from "zod";

// GET /api/v1/admin/users
// List all staff users (non-applicants): R001, R002, R003, R004
// Query: ?page=1&limit=20&q=search&roleCode=R003&status=active
export async function GET(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const { searchParams } = req.nextUrl;
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "20")));
    const q = searchParams.get("q")?.trim() ?? "";
    const roleCode = searchParams.get("roleCode")?.trim() ?? "";
    const status = searchParams.get("status")?.trim() ?? "";
    const skip = (page - 1) * limit;

    const staffRoleCodes = ["R001", "R002", "R003", "R004"];

    const where: object = {
      role: roleCode ? { code: roleCode } : { code: { in: staffRoleCodes } },
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { userId: { contains: q, mode: "insensitive" } },
              { registration: { name: { contains: q, mode: "insensitive" } } },
              { registration: { email: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const [total, users] = await Promise.all([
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
          role: { select: { code: true, name: true } },
          registration: {
            select: {
              id: true,
              name: true,
              email: true,
              mobileNumber: true,
              designation: true,
              officeId: true,
              office: { select: { id: true, name: true } },
            },
          },
        },
      }),
    ]);

    return ok({
      users,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (e) {
    console.error("[GET /api/v1/admin/users]", e);
    return serverError();
  }
}

const CreateUserSchema = z.object({
  userId: z.string().min(3, "userId min 3 chars").max(64).regex(/^[a-z0-9_]+$/, "userId: lowercase letters, numbers, underscores only"),
  password: z.string().min(8, "password min 8 chars"),
  roleCode: z.enum(["R002", "R003", "R004"], { message: "roleCode must be R002, R003, or R004" }),
  name: z.string().min(2, "name required"),
  email: z.string().email("invalid email"),
  mobileNumber: z.string().optional(),
  designation: z.string().optional(),
  officeId: z.string().uuid("invalid officeId").optional(),
});

// POST /api/v1/admin/users
// Create a new staff user (admin cannot create R001)
export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const body = await req.json().catch(() => null);
    const parsed = CreateUserSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const { userId, password, roleCode, name, email, mobileNumber, designation, officeId } = parsed.data;

    // Admin (R002) cannot create R002 — only superadmin can
    if (session.roleCode === "R002" && roleCode === "R002") {
      return badRequest("Admins cannot create other Admin accounts");
    }

    const existing = await db.login.findUnique({ where: { userId } });
    if (existing) return badRequest("User ID already taken");

    const emailExists = await db.registration.findFirst({ where: { email } });
    if (emailExists) return badRequest("Email already in use");

    const role = await db.role.findFirst({ where: { code: roleCode } });
    if (!role) return badRequest("Role not found");

    const hashed = await bcrypt.hash(password, 12);

    const login = await db.login.create({
      data: {
        userId,
        password: hashed,
        roleId: role.id,
        status: "active",
        createdBy: session.userId,
        registration: {
          create: {
            name,
            email,
            mobileNumber: mobileNumber ?? null,
            designation: designation ?? null,
            officeId: officeId ?? null,
            status: "active",
            createdBy: session.userId,
          },
        },
      },
      select: { id: true, userId: true, status: true, role: { select: { code: true, name: true } } },
    });

    await db.activityLog.create({
      data: {
        description: `Staff user ${userId} created by ${session.userId}`,
        referenceId: login.id,
        referenceName: "login",
        createdBy: session.userId,
      },
    });

    return ok(login, "User created successfully");
  } catch (e) {
    console.error("[POST /api/v1/admin/users]", e);
    return serverError();
  }
}
