import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, serverError } from "@/lib/api";
import { z } from "zod";

type Params = { params: Promise<{ id: string }> };

const Schema = z.object({
  remarks: z.string().min(10, "Please describe what review documents are required (at least 10 characters)"),
});

// POST /api/v1/applications/:id/request-review-documents
// Receiver/Admin: REVIEW → REVIEW_DOCUMENT_REQUIRED
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R003"]);
    if ("status" in session) return session;

    const { id } = await params;

    const body = await req.json().catch(() => ({}));
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const app = await db.application.findUnique({ where: { id } });
    if (!app) return notFound("Application not found");

    const eligible = ["REVIEW", "REVIEW_DOCUMENT_RECEIVED"];
    if (!eligible.includes(app.status)) {
      return badRequest(
        `Review document request is only valid when status is REVIEW or REVIEW_DOCUMENT_RECEIVED. Current: ${app.status}`
      );
    }

    const now = new Date();

    await db.application.update({
      where: { id },
      data: {
        status: "REVIEW_DOCUMENT_REQUIRED",
        reviewDocRequiredOn: now,
        reviewDocRequiredBy: session.userId,
        reviewDocRemarks: { remarks: parsed.data.remarks },
        editedOn: now,
        editedBy: session.userId,
      },
    });

    await db.applicationHistory.create({
      data: {
        applicationId: id,
        previousData: { status: app.status },
        changeType: "status_change",
        changedBy: session.userId,
      },
    });

    await db.activityLog.create({
      data: {
        description: `Review documents requested for application ${app.referenceNo ?? id} by ${session.userId}`,
        referenceId: id,
        referenceName: "application",
        createdBy: session.userId,
      },
    });

    return ok(null, "Review document request sent to applicant");
  } catch (e) {
    console.error("[request-review-documents]", e);
    return serverError();
  }
}
