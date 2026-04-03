import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, serverError } from "@/lib/api";
import { z } from "zod";
import bcrypt from "bcryptjs";

// GET /api/v1/admin/users/[id]
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const { id } = await params;

    const user = await db.login.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        status: true,
        createdOn: true,
        createdBy: true,
        editedOn: true,
        editedBy: true,
        role: { select: { id: true, code: true, name: true } },
        registration: {
          select: {
            id: true,
            name: true,
            email: true,
            mobileNumber: true,
            designation: true,
            status: true,
            officeId: true,
            office: { select: { id: true, name: true, code: true } },
          },
        },
      },
    });

    if (!user) return notFound("User not found");

    // Ensure user is staff (non-applicant)
    if (!["R001", "R002", "R003", "R004"].includes(user.role.code)) {
      return notFound("User not found");
    }

    return ok(user);
  } catch (e) {
    console.error("[GET /api/v1/admin/users/[id]]", e);
    return serverError();
  }
}

const UpdateUserSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  mobileNumber: z.string().optional().nullable(),
  designation: z.string().optional().nullable(),
  officeId: z.string().uuid().optional().nullable(),
  roleCode: z.enum(["R002", "R003", "R004"]).optional(),
  password: z.string().min(8).optional(),
});

// PATCH /api/v1/admin/users/[id]
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const { id } = await params;

    const existing = await db.login.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!existing) return notFound("User not found");
    if (!["R001", "R002", "R003", "R004"].includes(existing.role.code)) {
      return notFound("User not found");
    }

    // Admin (R002) cannot edit R001 or other R002 accounts
    if (session.roleCode === "R002") {
      if (existing.role.code === "R001" || existing.role.code === "R002") {
        return badRequest("Insufficient permission to modify this user");
      }
    }

    const body = await req.json().catch(() => null);
    const parsed = UpdateUserSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const { name, email, mobileNumber, designation, officeId, roleCode, password } = parsed.data;

    // Check email uniqueness if changing
    if (email) {
      const emailExists = await db.registration.findFirst({
        where: { email, NOT: { loginId: id } },
      });
      if (emailExists) return badRequest("Email already in use");
    }

    const now = new Date();

    // Find role if updating
    let newRoleId: string | undefined;
    if (roleCode) {
      const role = await db.role.findFirst({ where: { code: roleCode } });
      if (!role) return badRequest("Role not found");
      newRoleId = role.id;
    }

    const hashedPassword = password ? await bcrypt.hash(password, 12) : undefined;

    const loginData: Record<string, unknown> = {
      editedOn: now,
      editedBy: session.userId,
    };
    if (newRoleId) loginData.roleId = newRoleId;
    if (hashedPassword) loginData.password = hashedPassword;

    const [updated] = await db.$transaction([
      db.login.update({
        where: { id },
        data: loginData,
        select: { id: true, userId: true, status: true, role: { select: { code: true, name: true } } },
      }),
      db.registration.update({
        where: { loginId: id },
        data: {
          ...(name !== undefined ? { name } : {}),
          ...(email !== undefined ? { email } : {}),
          ...(mobileNumber !== undefined ? { mobileNumber } : {}),
          ...(designation !== undefined ? { designation } : {}),
          ...(officeId !== undefined ? { officeId } : {}),
          editedOn: now,
          editedBy: session.userId,
        },
      }),
    ]);

    await db.activityLog.create({
      data: {
        description: `Staff user ${existing.userId} updated by ${session.userId}`,
        referenceId: id,
        referenceName: "login",
        createdBy: session.userId,
      },
    });

    return ok(updated, "User updated successfully");
  } catch (e) {
    console.error("[PATCH /api/v1/admin/users/[id]]", e);
    return serverError();
  }
}
