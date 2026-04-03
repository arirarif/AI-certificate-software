import { NextRequest, NextResponse } from "next/server";
import { verifyOtp } from "@/lib/otp";
import { ok, badRequest, unauthorized, tooManyRequests, serverError } from "@/lib/api";
import { z } from "zod";

const VerifyOtpSchema = z.object({
  // Accept both naming conventions
  otp_id: z.string().min(1).optional(),
  otpId: z.string().min(1).optional(),
  code: z.string().length(6).optional(),
  otp: z.string().length(6).optional(),
}).refine((d) => d.otp_id || d.otpId, { message: "otp_id or otpId is required" })
  .refine((d) => d.code || d.otp, { message: "code or otp is required" });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = VerifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("otp_id/otpId and code/otp (6 digits) are required");
    }

    const otp_id = parsed.data.otp_id ?? parsed.data.otpId!;
    const code = parsed.data.code ?? parsed.data.otp!;
    const result = await verifyOtp(otp_id, code);

    if (!result.success) {
      if (result.error?.includes("Too many")) return tooManyRequests(result.error);
      if (result.error?.includes("expired")) {
        return NextResponse.json(
          { success: false, code: 410, message: result.error },
          { status: 410 }
        );
      }
      return unauthorized(result.error);
    }

    return ok({ verified: true }, "OTP verified");
  } catch (err) {
    console.error("[POST /api/v1/auth/verify-otp]", err);
    return serverError();
  }
}
