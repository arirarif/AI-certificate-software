import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, forbidden, serverError } from "@/lib/api";
import { sendMail } from "@/lib/mailer";

type Params = { params: Promise<{ id: string }> };

// POST /api/v1/applications/[id]/pending
// Approver: FOR_APPROVAL → PENDING (request additional documents from applicant)
// Body: { remarks: string (min 10 chars) }
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R004"]);
    if ("status" in session) return session;

    const { id } = await params;
    const body = await req.json().catch(() => ({}));

    if (!body.remarks || String(body.remarks).trim().length < 10) {
      return badRequest("remarks is required (min 10 characters)");
    }

    const app = await db.application.findUnique({ where: { id } });
    if (!app) return notFound("Application not found");
    if (app.status !== "FOR_APPROVAL") {
      return forbidden(`Cannot request additional documents — current status is ${app.status}`);
    }

    const remarks = String(body.remarks).trim();
    const now = new Date();

    await db.application.update({
      where: { id },
      data: {
        status: "PENDING",
        addlDocRequiredOn: now,
        addlDocRequiredBy: session.userId,
        addlDocRemarks: remarks,
        editedOn: now,
        editedBy: session.userId,
      },
    });

    await db.applicationHistory.create({
      data: {
        applicationId: id,
        previousData: { status: "FOR_APPROVAL" },
        changeType: "status_change",
        changedBy: session.userId,
      },
    });

    await db.activityLog.create({
      data: {
        description: `Application ${app.referenceNo ?? id} set to PENDING by ${session.userId}. Additional documents requested.`,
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
          subject: `Additional Documents Required — ${app.referenceNo ?? id}`,
          html: `<p>Dear Applicant,</p>
<p>The approver has requested additional documents for your application <strong>${app.referenceNo ?? id}</strong>.</p>
<p><strong>Remarks:</strong> ${remarks}</p>
<p>Please log in to the portal and upload the required documents.</p>`,
        }).catch((e) => console.error("[mail] pending:", e));
      }
    }

    return ok(null, "Application set to pending — additional documents requested");
  } catch (e) {
    console.error("[pending]", e);
    return serverError();
  }
}
