import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, forbidden, serverError } from "@/lib/api";
import { sendMail } from "@/lib/mailer";

type Params = { params: Promise<{ id: string }> };

// POST /api/v1/applications/[id]/approve
// Approves the application from FOR_APPROVAL or HEARING status
// Body: { rulingNo, hsCode?, decisionText?, conditions?, decisionDate? }
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R004"]);
    if ("status" in session) return session;

    const { id } = await params;
    const body = await req.json().catch(() => ({}));

    if (!body.rulingNo || String(body.rulingNo).trim().length < 3) {
      return badRequest("rulingNo is required (min 3 characters)");
    }

    const app = await db.application.findUnique({ where: { id } });
    if (!app) return notFound("Application not found");
    if (!["FOR_APPROVAL", "HEARING"].includes(app.status)) {
      return forbidden(`Cannot approve — current status is ${app.status}`);
    }

    const rulingNo = String(body.rulingNo).trim();
    const existingRuling = await db.ruling.findUnique({ where: { rulingNo } });
    if (existingRuling) return badRequest("Ruling number already exists");

    const now = new Date();
    const prevStatus = app.status;

    await db.application.update({
      where: { id },
      data: {
        status: "APPROVED",
        approvedOn: now,
        approvedBy: session.userId,
        rulingNo,
        rulingIssuedOn: now,
        editedOn: now,
        editedBy: session.userId,
      },
    });

    await db.ruling.create({
      data: {
        rulingNo,
        applicationId: id,
        decisionText: body.decisionText ? String(body.decisionText) : null,
        hsCode: body.hsCode ? String(body.hsCode) : null,
        conditions: body.conditions ? String(body.conditions) : null,
        decisionDate: body.decisionDate ? new Date(body.decisionDate) : now,
        issuedBy: session.userId,
        status: "active",
        createdBy: session.userId,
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
        description: `Application ${app.referenceNo ?? id} approved by ${session.userId}. Ruling: ${rulingNo}`,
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
          subject: `Certificate Issued — ${app.referenceNo ?? id}`,
          html: `<p>Dear Submitter,</p>
<p>Your AI safety certification request <strong>${app.referenceNo ?? id}</strong> has been <strong>approved</strong>.</p>
<p>Certificate ID: <strong>${rulingNo}</strong></p>
<p>Please log in to the NEXUS portal to view your certificate.</p>`,
        }).catch((e) => console.error("[mail] approve:", e));
      }
    }

    return ok(null, "Application approved successfully");
  } catch (e) {
    console.error("[approve]", e);
    return serverError();
  }
}
