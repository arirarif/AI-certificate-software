import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, serverError } from "@/lib/api";
import { z } from "zod";

// PATCH /api/v1/admin/offices/[id]
// Also handles soft-delete via DELETE method
const UpdateOfficeSchema = z.object({
  name: z.string().min(2).optional(),
  code: z.string().min(1).max(50).optional().nullable(),
  type: z.string().optional().nullable(),
  emailAddress: z.string().email().optional().nullable().or(z.literal("")),
  parentId: z.string().uuid().optional().nullable(),
  status: z.enum(["Active", "Inactive"]).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const { id } = await params;

    const existing = await db.office.findUnique({ where: { id } });
    if (!existing) return notFound("Office not found");

    const body = await req.json().catch(() => null);
    const parsed = UpdateOfficeSchema.safeParse(body);
    if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Invalid input");

    const { name, code, type, emailAddress, parentId, status } = parsed.data;

    // Code uniqueness check (exclude self)
    if (code) {
      const clash = await db.office.findFirst({ where: { code, NOT: { id } } });
      if (clash) return badRequest("Office code already in use");
    }

    // Prevent circular parent
    if (parentId && parentId === id) return badRequest("Office cannot be its own parent");

    const updated = await db.office.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(code !== undefined ? { code } : {}),
        ...(type !== undefined ? { type } : {}),
        ...(emailAddress !== undefined ? { emailAddress: emailAddress || null } : {}),
        ...(parentId !== undefined ? { parentId } : {}),
        ...(status !== undefined ? { status } : {}),
      },
      select: { id: true, name: true, code: true, type: true, status: true },
    });

    await db.activityLog.create({
      data: {
        description: `Office '${existing.name}' updated by ${session.userId}`,
        referenceId: id,
        referenceName: "office",
        createdBy: session.userId,
      },
    });

    return ok(updated, "Office updated successfully");
  } catch (e) {
    console.error("[PATCH /api/v1/admin/offices/[id]]", e);
    return serverError();
  }
}

// DELETE /api/v1/admin/offices/[id] — soft delete (set status = Inactive)
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const { id } = await params;

    const existing = await db.office.findUnique({ where: { id } });
    if (!existing) return notFound("Office not found");

    // Check if any active staff are assigned to this office
    const staffCount = await db.registration.count({ where: { officeId: id, status: "active" } });
    if (staffCount > 0) {
      return badRequest(`Cannot deactivate office with ${staffCount} active staff member(s)`);
    }

    await db.office.update({
      where: { id },
      data: { status: "Inactive" },
    });

    await db.activityLog.create({
      data: {
        description: `Office '${existing.name}' deactivated by ${session.userId}`,
        referenceId: id,
        referenceName: "office",
        createdBy: session.userId,
      },
    });

    return ok({ id }, "Office deactivated successfully");
  } catch (e) {
    console.error("[DELETE /api/v1/admin/offices/[id]]", e);
    return serverError();
  }
}
