import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, serverError } from "@/lib/api";
import { sendMail, applicationAcceptedEmail } from "@/lib/mailer";

type Params = { params: Promise<{ id: string }> };

// POST /api/v1/applications/:id/accept
// Receiver: Submitted → ACCEPTED
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R003"]);
    if ("status" in session) return session;

    const { id } = await params;

    const app = await db.application.findUnique({ where: { id } });
    if (!app) return notFound("Application not found");

    if (app.status !== "Submitted") {
      return badRequest(
        `Only Submitted applications can be accepted. Current: ${app.status}`
      );
    }

    const now = new Date();

    await db.application.update({
      where: { id },
      data: {
        status: "ACCEPTED",
        acceptedOn: now,
        acceptedBy: session.userId,
        editedOn: now,
        editedBy: session.userId,
      },
    });

    await db.applicationHistory.create({
      data: {
        applicationId: id,
        previousData: { status: "Submitted" },
        changeType: "status_change",
        changedBy: session.userId,
      },
    });

    await db.activityLog.create({
      data: {
        description: `Application ${app.referenceNo ?? id} accepted by ${session.userId}`,
        referenceId: id,
        referenceName: "application",
        createdBy: session.userId,
      },
    });

    // Send email notification to applicant
    if (app.loginId) {
      const reg = await db.registration.findFirst({ where: { loginId: app.loginId }, select: { email: true } });
      if (reg?.email) {
        sendMail({
          to: reg.email,
          subject: `Application ${app.referenceNo ?? id} Accepted`,
          html: applicationAcceptedEmail(app.referenceNo ?? id, app.productName ?? ""),
        }).catch((e) => console.error("[mail] accept:", e));
      }
    }

    return ok(null, "Application accepted successfully");
  } catch (e) {
    console.error("[accept]", e);
    return serverError();
  }
}
