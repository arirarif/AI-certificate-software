import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, forbidden, serverError } from "@/lib/api";
import { sendMail } from "@/lib/mailer";
import { z } from "zod";

type Params = { params: Promise<{ id: string }> };

const Schema = z.object({
  cause: z.string().min(10, "Rejection cause is required (min 10 characters)"),
});

// POST /api/v1/applications/[id]/reject-review
// Approver: REVIEW | REVIEW_DOCUMENT_RECEIVED → REVIEW_REJECTED
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R004"]);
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
      return forbidden(
        `Cannot reject review — current status is ${app.status}. Expected: REVIEW or REVIEW_DOCUMENT_RECEIVED`
      );
    }

    const now = new Date();
    const prevStatus = app.status;

    await db.application.update({
      where: { id },
      data: {
        status: "REVIEW_REJECTED",
        reviewDecisionOn: now,
        reviewDecisionBy: session.userId,
        reviewRejectionCause: {
          cause: parsed.data.cause,
          rejectedBy: session.userId,
          rejectedAt: now.toISOString(),
        },
        editedOn: now,
        editedBy: session.userId,
      },
    });

    await db.applicationHistory.create({
      data: {
        applicationId: id,
        previousData: { status: prevStatus },
        changeType: "status_change",
        changedBy: session.userId,
      },
    });

    await db.activityLog.create({
      data: {
        description: `Review rejected for application ${app.referenceNo ?? id} by ${session.userId}`,
        referenceId: id,
        referenceName: "application",
        createdBy: session.userId,
      },
    });

    // Notify applicant (non-fatal)
    if (app.loginId) {
      const reg = await db.registration.findFirst({
        where: { loginId: app.loginId },
        select: { email: true },
      });
      if (reg?.email) {
        sendMail({
          to: reg.email,
          subject: `Review Rejected — ${app.referenceNo ?? id}`,
          html: `<p>Dear Submitter,</p>
<p>Your review request for AI safety certification <strong>${app.referenceNo ?? id}</strong> has been <strong>rejected</strong>.</p>
<p><strong>Reason:</strong> ${parsed.data.cause}</p>
<p>Please log in to the portal for further details.</p>`,
        }).catch((e) => console.error("[mail] reject-review:", e));
      }
    }

    return ok(null, "Review rejected successfully");
  } catch (e) {
    console.error("[reject-review]", e);
    return serverError();
  }
}
