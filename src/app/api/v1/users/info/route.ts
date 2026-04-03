import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAuth, ok, serverError } from "@/lib/api";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth(req);
    if ("status" in session) return session;

    const login = await db.login.findUnique({
      where: { id: session.sub },
      include: {
        role: true,
        registration: { include: { office: true } },
        notifications: {
          where: { isMarked: "No" },
          orderBy: { createdOn: "desc" },
          take: 20,
        },
      },
    });

    if (!login) return serverError("User not found");

    const unreadCount = await db.notification.count({
      where: { loginId: session.sub, isMarked: "No" },
    });

    return ok({
      login_id: login.id,
      user_id: login.userId,
      role: { code: login.role.code, name: login.role.name },
      profile: login.registration,
      notifications: login.notifications,
      unread_count: unreadCount,
    });
  } catch (err) {
    console.error("[GET /api/v1/users/info]", err);
    return serverError();
  }
}
