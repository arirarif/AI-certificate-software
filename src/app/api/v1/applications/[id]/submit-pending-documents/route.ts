import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, notFound, forbidden, serverError } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

// POST /api/v1/applications/[id]/submit-pending-documents
// Applicant: PENDING → FOR_APPROVAL (re-queue for approver review)
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R005"]);
    if ("status" in session) return session;

    const { id } = await params;

    const app = await db.application.findUnique({ where: { id } });
    if (!app) return notFound("Application not found");
    if (app.status !== "PENDING") {
      return forbidden(`Cannot submit documents — current status is ${app.status}`);
    }

    // Ensure the applicant owns this application
    if (app.loginId !== session.sub) {
      return forbidden("You do not have permission to submit documents for this application");
    }

    const now = new Date();

    await db.application.update({
      where: { id },
      data: {
        status: "FOR_APPROVAL",
        addlDocSubmittedOn: now,
        editedOn: now,
        editedBy: session.userId,
      },
    });

    await db.applicationHistory.create({
      data: {
        applicationId: id,
        previousData: { status: "PENDING" },
        changeType: "status_change",
        changedBy: session.userId,
      },
    });

    await db.activityLog.create({
      data: {
        description: `Additional documents submitted by applicant ${session.userId} for application ${app.referenceNo ?? id}`,
        referenceId: id,
        referenceName: "application",
        createdBy: session.userId,
      },
    });

    return ok(null, "Documents submitted — application returned to approval queue");
  } catch (e) {
    console.error("[submit-pending-documents]", e);
    return serverError();
  }
}
