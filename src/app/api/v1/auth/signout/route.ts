import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/api";
import { ok, serverError } from "@/lib/api";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth(req);
    if ("status" in session) return session;

    await db.loginLog.updateMany({
      where: { loginId: session.sub, status: "Signin" },
      data: { status: "Signout", signoutTime: new Date() },
    });

    await db.activityLog.create({
      data: {
        description: `User ${session.userId} signed out`,
        referenceId: session.sub,
        referenceName: "login",
        createdBy: session.userId,
      },
    });

    return ok(null, "Signed out successfully");
  } catch (err) {
    console.error("[GET /api/v1/auth/signout]", err);
    return serverError();
  }
}
