import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, forbidden, serverError } from "@/lib/api";

const schema = z.object({
  cause: z.string().min(20, "Please provide a detailed reason (at least 20 characters)"),
});

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R005"]);
    if ("status" in session) return session;

    const { id } = await params;

    const app = await db.application.findUnique({ where: { id } });
    if (!app) return notFound("Application not found");
    if (app.loginId !== session.sub) return forbidden("Access denied");

    const reviewableStatuses = ["APPROVED", "APPROVED_HEARING", "REJECTED"];
    if (!reviewableStatuses.includes(app.status)) {
      return badRequest(
        `Review can only be requested for Approved or Rejected applications. Current: ${app.status}`
      );
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const now = new Date();
    await db.application.update({
      where: { id },
      data: {
        status: "REVIEW",
        reviewSubmittedOn: now,
        reviewCause: { cause: parsed.data.cause, requestedBy: session.userId, requestedAt: now.toISOString() },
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
        description: `Review request submitted for application ${app.referenceNo ?? id}`,
        referenceId: id,
        referenceName: "application",
        createdBy: session.userId,
      },
    });

    return ok(null, "Review request submitted successfully");
  } catch (err) {
    console.error("[POST /api/v1/applications/[id]/review]", err);
    return serverError();
  }
}
