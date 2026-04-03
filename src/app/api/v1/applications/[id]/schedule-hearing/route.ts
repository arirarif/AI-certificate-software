import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, forbidden, serverError } from "@/lib/api";
import { sendMail } from "@/lib/mailer";

type Params = { params: Promise<{ id: string }> };

// POST /api/v1/applications/[id]/schedule-hearing
// Approver: FOR_APPROVAL → HEARING (schedules a hearing; creates Hearing record)
// Body: { scheduledDate: ISO string, venue: string, note?: string, emailRecipients?: string[] }
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R004"]);
    if ("status" in session) return session;

    const { id } = await params;
    const body = await req.json().catch(() => ({}));

    if (!body.scheduledDate) {
      return badRequest("scheduledDate is required");
    }
    if (!body.venue || String(body.venue).trim().length < 3) {
      return badRequest("venue is required (min 3 characters)");
    }

    const scheduledDate = new Date(body.scheduledDate);
    if (isNaN(scheduledDate.getTime())) {
      return badRequest("scheduledDate must be a valid ISO date string");
    }

    const app = await db.application.findUnique({ where: { id } });
    if (!app) return notFound("Application not found");
    if (app.status !== "FOR_APPROVAL") {
      return forbidden(`Cannot schedule hearing — current status is ${app.status}`);
    }

    const venue = String(body.venue).trim();
    const note: string | null = body.note ? String(body.note).trim() : null;
    const emailRecipients: string[] = Array.isArray(body.emailRecipients) ? body.emailRecipients : [];
    const now = new Date();

    // Get applicant email to include as default recipient
    let applicantEmail: string | null = null;
    if (app.loginId) {
      const reg = await db.registration.findFirst({ where: { loginId: app.loginId }, select: { email: true } });
      applicantEmail = reg?.email ?? null;
    }
    const allRecipients = applicantEmail
      ? Array.from(new Set([applicantEmail, ...emailRecipients]))
      : emailRecipients;

    const hearing = await db.hearing.create({
      data: {
        applicationId: id,
        scheduledDate,
        venue,
        note,
        emailRecipients: allRecipients,
        emailSubject: `Panel Review Scheduled — ${app.referenceNo ?? id}`,
        emailBody: `An expert panel review has been scheduled for your certification request on ${scheduledDate.toDateString()} at ${venue}.`,
        status: "Active",
      },
    });

    await db.application.update({
      where: { id },
      data: {
        status: "HEARING",
        hearingRequiredOn: now,
        hearingRequiredBy: session.userId,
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
        description: `Hearing scheduled for application ${app.referenceNo ?? id} on ${scheduledDate.toDateString()} by ${session.userId}`,
        referenceId: id,
        referenceName: "application",
        createdBy: session.userId,
      },
    });

    // Notify recipients (non-fatal)
    if (allRecipients.length > 0) {
      sendMail({
        to: allRecipients.join(","),
        subject: `Panel Review Scheduled — ${app.referenceNo ?? id}`,
        html: `<p>Dear Submitter,</p>
<p>An expert panel review has been scheduled for AI safety certification <strong>${app.referenceNo ?? id}</strong>.</p>
<p><strong>Date:</strong> ${scheduledDate.toDateString()}</p>
<p><strong>Venue:</strong> ${venue}</p>
${note ? `<p><strong>Note:</strong> ${note}</p>` : ""}
<p>Please attend the panel review at the scheduled time.</p>`,
      }).catch((e) => console.error("[mail] schedule-hearing:", e));
    }

    return ok({ hearingId: hearing.id }, "Panel review scheduled successfully");
  } catch (e) {
    console.error("[schedule-hearing]", e);
    return serverError();
  }
}
