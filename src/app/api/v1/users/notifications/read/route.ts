import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAuth, ok, badRequest, serverError } from "@/lib/api";
import { z } from "zod";

const ReadSchema = z.object({ id: z.string().uuid() });

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(req);
    if ("status" in session) return session;

    const body = await req.json().catch(() => null);
    const parsed = ReadSchema.safeParse(body ?? {});
    if (!parsed.success) return badRequest("Invalid notification id");

    await db.notification.updateMany({
      where: { id: parsed.data.id, loginId: session.sub },
      data: { isMarked: "Yes", markedOn: new Date() },
    });

    return ok(null, "Notification marked as read");
  } catch (err) {
    console.error("[POST /api/v1/users/notifications/read]", err);
    return serverError();
  }
}
