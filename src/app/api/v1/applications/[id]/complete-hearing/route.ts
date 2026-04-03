import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, notFound, forbidden, serverError } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

// POST /api/v1/applications/[id]/complete-hearing
// Approver: marks hearing as completed; status stays HEARING until approve/reject
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R004"]);
    if ("status" in session) return session;

    const { id } = await params;

    const app = await db.application.findUnique({ where: { id } });
    if (!app) return notFound("Application not found");
    if (app.status !== "HEARING") {
      return forbidden(`Cannot complete hearing — current status is ${app.status}`);
    }

    const now = new Date();

    // Mark the most recent active hearing as Completed
    await db.hearing.updateMany({
      where: { applicationId: id, status: "Active" },
      data: { status: "Completed" },
    });

    await db.application.update({
      where: { id },
      data: {
        hearingCompletedOn: now,
        hearingCompletedBy: session.userId,
        editedOn: now,
        editedBy: session.userId,
      },
    });

    await db.applicationHistory.create({
      data: {
        applicationId: id,
        previousData: { status: "HEARING" },
        changeType: "hearing_completed",
        changedBy: session.userId,
      },
    });

    await db.activityLog.create({
      data: {
        description: `Hearing completed for application ${app.referenceNo ?? id} by ${session.userId}`,
        referenceId: id,
        referenceName: "application",
        createdBy: session.userId,
      },
    });

    return ok(null, "Hearing marked as completed");
  } catch (e) {
    console.error("[complete-hearing]", e);
    return serverError();
  }
}
