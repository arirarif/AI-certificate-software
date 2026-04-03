import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { verifyRefreshToken, signAccessToken } from "@/lib/jwt";
import { ok, badRequest, unauthorized, serverError } from "@/lib/api";
import { z } from "zod";

const RefreshSchema = z.object({
  refresh_token: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = RefreshSchema.safeParse(body);
    if (!parsed.success) return badRequest("refresh_token is required");

    const { refresh_token } = parsed.data;

    const payload = await verifyRefreshToken(refresh_token);
    if (!payload) return unauthorized("Invalid or expired refresh token");

    const logEntry = await db.loginLog.findFirst({
      where: { refreshToken: refresh_token },
    });

    if (!logEntry) {
      return unauthorized("Session not found");
    }

    const newAccessToken = await signAccessToken({
      sub: payload.sub,
      userId: payload.userId,
      roleCode: payload.roleCode,
      roleName: payload.roleName,
      name: payload.name,
      email: payload.email,
    });

    await db.loginLog.update({
      where: { id: logEntry.id },
      data: {
        accessToken: newAccessToken,
        signoutTime: new Date(Date.now() + 30 * 60 * 1000),
      },
    });

    return ok(
      { access_token: newAccessToken, refresh_token },
      "Token refreshed"
    );
  } catch (err) {
    console.error("[POST /api/v1/auth/refresh]", err);
    return serverError();
  }
}
