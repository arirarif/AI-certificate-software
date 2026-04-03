import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { ok, badRequest, notFound, serverError } from "@/lib/api";
import { z } from "zod";

const SetPasswordSchema = z.object({
  email: z.string().email(),
  otp_id: z.string().min(1),
  new_password: z.string().min(8),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = SetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("email, otp_id, and new_password (min 8 chars) are required");
    }

    const { email, otp_id, new_password } = parsed.data;

    // Confirm OTP was verified
    const otp = await db.otp.findUnique({ where: { id: otp_id } });
    if (!otp || otp.status !== "verified" || otp.email !== email) {
      return badRequest("OTP not verified. Please complete OTP verification first.");
    }

    const registration = await db.registration.findFirst({
      where: { email },
      include: { login: true },
    });

    if (!registration) {
      return notFound("No account found with this email");
    }

    const hash = await bcrypt.hash(new_password, 12);
    await db.login.update({
      where: { id: registration.loginId },
      data: { password: hash },
    });

    // Invalidate OTP
    await db.otp.update({
      where: { id: otp_id },
      data: { status: "expired" },
    });

    await db.activityLog.create({
      data: {
        description: `Password reset for user ${registration.email}`,
        referenceId: registration.loginId,
        referenceName: "login",
        createdBy: "system",
      },
    });

    return ok(null, "Password updated successfully");
  } catch (err) {
    console.error("[POST /api/v1/auth/set-password]", err);
    return serverError();
  }
}
