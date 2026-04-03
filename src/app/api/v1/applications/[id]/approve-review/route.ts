import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, forbidden, serverError } from "@/lib/api";
import { sendMail } from "@/lib/mailer";
import { z } from "zod";

type Params = { params: Promise<{ id: string }> };

const Schema = z.object({
  rulingNo: z.string().min(3, "rulingNo is required (min 3 characters)"),
  decisionText: z.string().optional(),
  hsCode: z.string().optional(),
  conditions: z.string().optional(),
  decisionDate: z.string().optional(),
});

// POST /api/v1/applications/[id]/approve-review
// Approver: REVIEW | REVIEW_DOCUMENT_RECEIVED → APPROVED (issues new ruling, updates existing)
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
        `Cannot approve review — current status is ${app.status}. Expected: REVIEW or REVIEW_DOCUMENT_RECEIVED`
      );
    }

    const rulingNo = parsed.data.rulingNo.trim();

    // Ruling must be unique unless it's the same application's existing ruling being updated
    const existingRuling = await db.ruling.findUnique({ where: { rulingNo } });
    if (existingRuling && existingRuling.applicationId !== id) {
      return badRequest("Ruling number already in use by another application");
    }

    const now = new Date();
    const prevStatus = app.status;
    const decisionDate = parsed.data.decisionDate ? new Date(parsed.data.decisionDate) : now;

    await db.application.update({
      where: { id },
      data: {
        status: "APPROVED",
        approvedOn: now,
        approvedBy: session.userId,
        rulingNo,
        rulingIssuedOn: now,
        reviewDecisionOn: now,
        reviewDecisionBy: session.userId,
        editedOn: now,
        editedBy: session.userId,
      },
    });

    // Upsert ruling — update if already exists for this application, create otherwise
    if (existingRuling) {
      await db.ruling.update({
        where: { rulingNo },
        data: {
          decisionText: parsed.data.decisionText ?? existingRuling.decisionText,
          hsCode: parsed.data.hsCode ?? existingRuling.hsCode,
          conditions: parsed.data.conditions ?? existingRuling.conditions,
          decisionDate,
          issuedBy: session.userId,
          editedOn: now,
          editedBy: session.userId,
        },
      });
    } else {
      await db.ruling.create({
        data: {
          rulingNo,
          applicationId: id,
          decisionText: parsed.data.decisionText ?? null,
          hsCode: parsed.data.hsCode ?? null,
          conditions: parsed.data.conditions ?? null,
          decisionDate,
          issuedBy: session.userId,
          status: "active",
          createdBy: session.userId,
        },
      });
    }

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
        description: `Review approved for application ${app.referenceNo ?? id} by ${session.userId}. New ruling: ${rulingNo}`,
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
          subject: `Review Approved — ${app.referenceNo ?? id}`,
          html: `<p>Dear Submitter,</p>
<p>Your review request for AI safety certification <strong>${app.referenceNo ?? id}</strong> has been <strong>approved</strong>.</p>
<p>New Certificate ID: <strong>${rulingNo}</strong></p>
<p>Please log in to the NEXUS portal to view your updated certificate.</p>`,
        }).catch((e) => console.error("[mail] approve-review:", e));
      }
    }

    return ok(null, "Review approved — new ruling issued");
  } catch (e) {
    console.error("[approve-review]", e);
    return serverError();
  }
}
