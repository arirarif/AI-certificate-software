import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, serverError } from "@/lib/api";

// PATCH /api/v1/admin/users/[id]/status
// Body: { status: "active" | "inactive" }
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

    // Prevent self-deactivation
    if (existing.userId === session.userId) {
      return badRequest("Cannot change your own account status");
    }

    // Admin (R002) cannot deactivate R001 or R002 accounts
    if (session.roleCode === "R002") {
      if (existing.role.code === "R001" || existing.role.code === "R002") {
        return badRequest("Insufficient permission to modify this user");
      }
    }

    const body = await req.json().catch(() => null);
    const newStatus = body?.status;
    if (!["active", "inactive"].includes(newStatus)) {
      return badRequest("status must be 'active' or 'inactive'");
    }

    const updated = await db.login.update({
      where: { id },
      data: { status: newStatus, editedOn: new Date(), editedBy: session.userId },
      select: { id: true, userId: true, status: true },
    });

    await db.activityLog.create({
      data: {
        description: `Staff user ${existing.userId} status set to '${newStatus}' by ${session.userId}`,
        referenceId: id,
        referenceName: "login",
        createdBy: session.userId,
      },
    });

    return ok(updated, `User ${newStatus === "active" ? "activated" : "deactivated"} successfully`);
  } catch (e) {
    console.error("[PATCH /api/v1/admin/users/[id]/status]", e);
    return serverError();
  }
}
