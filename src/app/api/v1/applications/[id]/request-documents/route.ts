import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, serverError } from "@/lib/api";
import { z } from "zod";
import { sendMail, documentsRequestedEmail } from "@/lib/mailer";

type Params = { params: Promise<{ id: string }> };

const Schema = z.object({
  remarks: z.string().min(10, "Please describe what documents are required (at least 10 characters)"),
});

// POST /api/v1/applications/:id/request-documents
// Receiver: ACCEPTED → DOCUMENT_REQUIRED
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

    const eligible = ["ACCEPTED", "RECEIVED_DOCUMENTS"];
    if (!eligible.includes(app.status)) {
      return badRequest(
        `Cannot request documents for an application with status: ${app.status}`
      );
    }

    const now = new Date();

    await db.application.update({
      where: { id },
      data: {
        status: "DOCUMENT_REQUIRED",
        addDocRequiredOn: now,
        addDocRequiredBy: session.userId,
        addDocRemarks: parsed.data.remarks,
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
        description: `Additional documents requested for application ${app.referenceNo ?? id} by ${session.userId}`,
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
          subject: `Additional Documents Required — ${app.referenceNo ?? id}`,
          html: documentsRequestedEmail(app.referenceNo ?? id, parsed.data.remarks),
        }).catch((e) => console.error("[mail] request-documents:", e));
      }
    }

    return ok(null, "Document request sent to applicant");
  } catch (e) {
    console.error("[request-documents]", e);
    return serverError();
  }
}
