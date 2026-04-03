import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, forbidden, serverError } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R005"]);
    if ("status" in session) return session;

    const { id } = await params;

    const app = await db.application.findUnique({ where: { id } });
    if (!app) return notFound("Application not found");
    if (app.loginId !== session.sub) return forbidden("Access denied");
    if (app.status !== "Draft") return badRequest("Only Draft applications can be submitted");

    // Basic validation: must have product name
    if (!app.productName) return badRequest("Product name is required before submitting");

    const updated = await db.application.update({
      where: { id },
      data: {
        status: "Submitted",
        submittedOn: new Date(),
        submittedBy: session.userId,
        editedOn: new Date(),
        editedBy: session.userId,
      },
    });

    await db.applicationHistory.create({
      data: {
        applicationId: id,
        previousData: { status: "Draft" },
        changeType: "status_change",
        changedBy: session.userId,
      },
    });

    await db.activityLog.create({
      data: {
        description: `Application ${app.referenceNo ?? id} submitted by ${session.userId}`,
        referenceId: id,
        referenceName: "application",
        createdBy: session.userId,
      },
    });

    return ok({ id: updated.id, status: updated.status }, "Application submitted successfully");
  } catch (err) {
    console.error("[POST /api/v1/applications/[id]/submit]", err);
    return serverError();
  }
}
