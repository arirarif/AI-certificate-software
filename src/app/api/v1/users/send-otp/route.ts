import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { createOtp } from "@/lib/otp";
import { requireAuth, ok, badRequest, serverError } from "@/lib/api";
import { z } from "zod";

const SendOtpSchema = z.object({
  type: z.enum(["profile_update", "change_password"]),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(req);
    if ("status" in session) return session;

    const body = await req.json().catch(() => null);
    const parsed = SendOtpSchema.safeParse(body ?? {});
    if (!parsed.success) return badRequest("type must be profile_update or change_password");

    const registration = await db.registration.findFirst({
      where: { loginId: session.sub },
      select: { email: true },
    });
    if (!registration) return badRequest("Account not found");

    const otpId = await createOtp(registration.email, parsed.data.type, session.sub);

    // In production: send email. In dev: log to console.
    const otp = await db.otp.findUnique({ where: { id: otpId } });
    if (process.env.NODE_ENV !== "production") {
      console.log(`[OTP] ${parsed.data.type} for ${registration.email}: ${otp?.code}`);
    }

    return ok({ otpId }, "OTP sent to your registered email");
  } catch (err) {
    console.error("[POST /api/v1/users/send-otp]", err);
    return serverError();
  }
}
