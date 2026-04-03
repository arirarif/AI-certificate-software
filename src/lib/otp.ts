import crypto from "node:crypto";
import { db } from "./db";

export function generateOtp(): string {
  return crypto.randomInt(100000, 999999).toString();
}

export async function createOtp(
  email: string,
  type: string,
  loginId?: string
): Promise<string> {
  // Expire any existing active OTPs for this email+type
  await db.otp.updateMany({
    where: { email, type, status: "active" },
    data: { status: "expired" },
  });

  const code = generateOtp();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  const otp = await db.otp.create({
    data: {
      email,
      code,
      type,
      status: "active",
      attempts: 0,
      expiresAt,
      ...(loginId ? { loginId } : {}),
    },
  });

  return otp.id;
}

export async function verifyOtp(
  otpId: string,
  code: string
): Promise<{ success: boolean; error?: string }> {
  const otp = await db.otp.findUnique({ where: { id: otpId } });

  if (!otp || otp.status !== "active") {
    return { success: false, error: "OTP not found or already used" };
  }

  if (new Date() > otp.expiresAt) {
    await db.otp.update({ where: { id: otpId }, data: { status: "expired" } });
    return { success: false, error: "OTP has expired" };
  }

  if (otp.attempts >= 5) {
    await db.otp.update({ where: { id: otpId }, data: { status: "expired" } });
    return { success: false, error: "Too many attempts" };
  }

  if (otp.code !== code) {
    await db.otp.update({
      where: { id: otpId },
      data: { attempts: { increment: 1 } },
    });
    const remaining = 4 - otp.attempts;
    return {
      success: false,
      error: `Incorrect code. ${remaining} attempt${remaining !== 1 ? "s" : ""} remaining`,
    };
  }

  await db.otp.update({ where: { id: otpId }, data: { status: "verified" } });
  return { success: true };
}
