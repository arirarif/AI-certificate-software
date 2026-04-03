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

    const withdrawable = ["Draft", "Submitted"];
    if (!withdrawable.includes(app.status)) {
      return badRequest(`Cannot withdraw application with status: ${app.status}`);
    }

    await db.application.update({
      where: { id },
      data: {
        status: "Withdrawn",
        withdrawnOn: new Date(),
        editedOn: new Date(),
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
        description: `Application ${app.referenceNo ?? id} withdrawn by ${session.userId}`,
        referenceId: id,
        referenceName: "application",
        createdBy: session.userId,
      },
    });

    return ok(null, "Application withdrawn");
  } catch (err) {
    console.error("[POST /api/v1/applications/[id]/withdraw]", err);
    return serverError();
  }
}
