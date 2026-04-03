import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, serverError } from "@/lib/api";
import { z } from "zod";
import { sendMail, applicationRejectedEmail } from "@/lib/mailer";

type Params = { params: Promise<{ id: string }> };

const Schema = z.object({
  reason: z.string().min(10, "Please provide a reason (at least 10 characters)"),
});

// POST /api/v1/applications/:id/reject-submission
// Receiver: Submitted → REJECTED_A  (rejected at acceptance stage, before processing)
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

    if (app.status !== "Submitted") {
      return badRequest(
        `Only Submitted applications can be rejected at this stage. Current: ${app.status}`
      );
    }

    const now = new Date();

    await db.application.update({
      where: { id },
      data: {
        status: "REJECTED_A",
        rejectedOn: now,
        rejectedBy: session.userId,
        rejectionCause: { reason: parsed.data.reason, stage: "acceptance" },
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
        description: `Application ${app.referenceNo ?? id} rejected at acceptance by ${session.userId}`,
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
          subject: `Application ${app.referenceNo ?? id} Rejected`,
          html: applicationRejectedEmail(app.referenceNo ?? id, parsed.data.reason),
        }).catch((e) => console.error("[mail] reject-submission:", e));
      }
    }

    return ok(null, "Application rejected");
  } catch (e) {
    console.error("[reject-submission]", e);
    return serverError();
  }
}
