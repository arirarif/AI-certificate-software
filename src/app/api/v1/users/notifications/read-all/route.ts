import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAuth, ok, serverError } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(req);
    if ("status" in session) return session;

    await db.notification.updateMany({
      where: { loginId: session.sub, isMarked: "No" },
      data: { isMarked: "Yes", markedOn: new Date() },
    });

    return ok(null, "All notifications marked as read");
  } catch (err) {
    console.error("[POST /api/v1/users/notifications/read-all]", err);
    return serverError();
  }
}
