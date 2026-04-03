import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, serverError } from "@/lib/api";
import { sendMail, sentForApprovalEmail } from "@/lib/mailer";

type Params = { params: Promise<{ id: string }> };

// POST /api/v1/applications/:id/send-for-approval
// Receiver: ACCEPTED | RECEIVED_DOCUMENTS → FOR_APPROVAL
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R003"]);
    if ("status" in session) return session;

    const { id } = await params;

    const app = await db.application.findUnique({ where: { id } });
    if (!app) return notFound("Application not found");

    const eligible = ["ACCEPTED", "RECEIVED_DOCUMENTS"];
    if (!eligible.includes(app.status)) {
      return badRequest(
        `Application must be ACCEPTED or RECEIVED_DOCUMENTS to send for approval. Current: ${app.status}`
      );
    }

    const now = new Date();

    await db.application.update({
      where: { id },
      data: {
        status: "FOR_APPROVAL",
        sentForApprovalOn: now,
        sentForApprovalBy: session.userId,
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
        description: `Application ${app.referenceNo ?? id} sent for approval by ${session.userId}`,
        referenceId: id,
        referenceName: "application",
        createdBy: session.userId,
      },
    });

    if (app.loginId) {
      const reg = await db.registration.findFirst({ where: { loginId: app.loginId }, select: { email: true } });
      if (reg?.email) {
        sendMail({
          to: reg.email,
          subject: `Application ${app.referenceNo ?? id} Sent for Approval`,
          html: sentForApprovalEmail(app.referenceNo ?? id),
        }).catch((e) => console.error("[mail] send-for-approval:", e));
      }
    }

    return ok(null, "Application sent for approval");
  } catch (e) {
    console.error("[send-for-approval]", e);
    return serverError();
  }
}
