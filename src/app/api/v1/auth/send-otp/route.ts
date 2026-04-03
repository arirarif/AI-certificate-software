import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { createOtp } from "@/lib/otp";
import { ok, badRequest, serverError } from "@/lib/api";
import { z } from "zod";

const SendOtpSchema = z.object({
  // Accept either `email: string` or `to_email: string[]` for compatibility
  email: z.string().email().optional(),
  to_email: z.array(z.string().email()).min(1).optional(),
  type: z.enum(["registration", "password_reset", "profile_update"]),
}).refine((d) => d.email || (d.to_email && d.to_email.length > 0), {
  message: "email or to_email is required",
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = SendOtpSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("email and type are required");
    }

    const { type } = parsed.data;
    const email = parsed.data.email ?? parsed.data.to_email![0];

    const otpId = await createOtp(email, type);

    // In development, log the OTP code to the console for testing
    if (process.env.NODE_ENV === "development") {
      const otp = await db.otp.findUnique({ where: { id: otpId } });
      console.log(`[OTP] ${email} → code: ${otp?.code}`);
    }

    // Return both key formats for compatibility
    return ok({ otpId, otp_id: otpId }, "OTP sent successfully");
  } catch (err) {
    console.error("[POST /api/v1/auth/send-otp]", err);
    return serverError();
  }
}
