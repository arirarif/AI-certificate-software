import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, serverError } from "@/lib/api";

// PATCH /api/v1/admin/applicants/[id]/status
// Body: { status: "active" | "inactive" }
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const { id } = await params;

    const applicant = await db.login.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!applicant || applicant.role.code !== "R005") return notFound("Applicant not found");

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
        description: `Applicant ${applicant.userId} status set to '${newStatus}' by ${session.userId}`,
        referenceId: id,
        referenceName: "login",
        createdBy: session.userId,
      },
    });

    return ok(updated, `Applicant ${newStatus === "active" ? "activated" : "deactivated"} successfully`);
  } catch (e) {
    console.error("[PATCH /api/v1/admin/applicants/[id]/status]", e);
    return serverError();
  }
}
