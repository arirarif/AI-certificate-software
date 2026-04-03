import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, serverError } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

// POST /api/v1/applications/:id/submit-review-documents
// Applicant: REVIEW_DOCUMENT_REQUIRED → REVIEW_DOCUMENT_RECEIVED
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R005"]);
    if ("status" in session) return session;

    const { id } = await params;

    const app = await db.application.findUnique({ where: { id } });
    if (!app) return notFound("Application not found");

    if (app.loginId !== session.sub) {
      return badRequest("Access denied");
    }

    if (app.status !== "REVIEW_DOCUMENT_REQUIRED") {
      return badRequest(
        `Review document submission is only allowed when status is REVIEW_DOCUMENT_REQUIRED. Current: ${app.status}`
      );
    }

    const now = new Date();

    await db.application.update({
      where: { id },
      data: {
        status: "REVIEW_DOCUMENT_RECEIVED",
        reviewDocSubmittedOn: now,
        editedOn: now,
        editedBy: session.userId,
      },
    });

    await db.applicationHistory.create({
      data: {
        applicationId: id,
        previousData: { status: "REVIEW_DOCUMENT_REQUIRED" },
        changeType: "status_change",
        changedBy: session.userId,
      },
    });

    await db.activityLog.create({
      data: {
        description: `Review documents submitted for application ${app.referenceNo ?? id} by ${session.userId}`,
        referenceId: id,
        referenceName: "application",
        createdBy: session.userId,
      },
    });

    return ok(null, "Review documents submitted successfully");
  } catch (e) {
    console.error("[submit-review-documents]", e);
    return serverError();
  }
}
