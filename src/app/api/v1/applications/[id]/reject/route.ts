import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, forbidden, serverError } from "@/lib/api";
import { sendMail } from "@/lib/mailer";

type Params = { params: Promise<{ id: string }> };

// POST /api/v1/applications/[id]/reject
// Rejects the application from FOR_APPROVAL or HEARING status
// Body: { cause: string (min 20 chars) }
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R004"]);
    if ("status" in session) return session;

    const { id } = await params;
    const body = await req.json().catch(() => ({}));

    if (!body.cause || String(body.cause).trim().length < 20) {
      return badRequest("cause is required (min 20 characters)");
    }

    const app = await db.application.findUnique({ where: { id } });
    if (!app) return notFound("Application not found");
    if (!["FOR_APPROVAL", "HEARING"].includes(app.status)) {
      return forbidden(`Cannot reject — current status is ${app.status}`);
    }

    const cause = String(body.cause).trim();
    const now = new Date();
    const prevStatus = app.status;

    await db.application.update({
      where: { id },
      data: {
        status: "REJECTED",
        rejectedOn: now,
        rejectedBy: session.userId,
        rejectionCause: { cause, rejectedBy: session.userId },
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
        description: `Application ${app.referenceNo ?? id} rejected by ${session.userId}`,
        referenceId: id,
        referenceName: "application",
        createdBy: session.userId,
      },
    });

    // Notify applicant (non-fatal)
    if (app.loginId) {
      const reg = await db.registration.findFirst({ where: { loginId: app.loginId }, select: { email: true } });
      if (reg?.email) {
        sendMail({
          to: reg.email,
          subject: `Application Rejected — ${app.referenceNo ?? id}`,
          html: `<p>Dear Submitter,</p>
<p>Your AI safety certification request <strong>${app.referenceNo ?? id}</strong> has been <strong>rejected</strong>.</p>
<p><strong>Reason:</strong> ${cause}</p>
<p>Please log in to the NEXUS portal for further information.</p>`,
        }).catch((e) => console.error("[mail] reject:", e));
      }
    }

    return ok(null, "Application rejected");
  } catch (e) {
    console.error("[reject]", e);
    return serverError();
  }
}
