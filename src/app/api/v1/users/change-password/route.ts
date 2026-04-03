import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAuth, ok, badRequest, unauthorized, serverError } from "@/lib/api";
import { z } from "zod";
import bcrypt from "bcryptjs";

const ChangePasswordSchema = z.object({
  otpId: z.string().uuid(),
  newPassword: z
    .string()
    .min(8)
    .regex(/[A-Z]/, "Must contain uppercase")
    .regex(/[a-z]/, "Must contain lowercase")
    .regex(/[0-9]/, "Must contain number")
    .regex(/[@$!%*?&#^]/, "Must contain special character"),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(req);
    if ("status" in session) return session;

    const body = await req.json().catch(() => null);
    const parsed = ChangePasswordSchema.safeParse(body ?? {});
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const { otpId, newPassword } = parsed.data;

    // Verify OTP was verified and belongs to this user's email
    const registration = await db.registration.findFirst({
      where: { loginId: session.sub },
      select: { email: true },
    });
    if (!registration) return unauthorized("Account not found");

    const otp = await db.otp.findUnique({ where: { id: otpId } });
    if (!otp) return badRequest("Invalid OTP");
    if (otp.email !== registration.email) return unauthorized("OTP mismatch");
    if (otp.status !== "verified") return badRequest("OTP not verified or already used");
    if (otp.type !== "change_password") return badRequest("Invalid OTP type");

    const hashed = await bcrypt.hash(newPassword, 12);

    await db.$transaction([
      db.login.update({
        where: { id: session.sub },
        data: { password: hashed, editedOn: new Date(), editedBy: session.userId },
      }),
      db.otp.update({
        where: { id: otpId },
        data: { status: "used" },
      }),
    ]);

    return ok(null, "Password changed successfully");
  } catch (err) {
    console.error("[POST /api/v1/users/change-password]", err);
    return serverError();
  }
}
