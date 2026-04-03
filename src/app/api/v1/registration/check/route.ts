import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, badRequest, serverError } from "@/lib/api";
import { z } from "zod";

const CheckSchema = z.object({
  email: z.string().email(),
  // When true: returns 400 if account does NOT exist (used by forgot-password)
  // When false/omitted: returns 400 if account already EXISTS (used by sign-up)
  expect_exists: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = CheckSchema.safeParse(body);
    if (!parsed.success) return badRequest("Valid email is required");

    const { email, expect_exists } = parsed.data;

    const existing = await db.registration.findFirst({ where: { email } });

    if (expect_exists) {
      // Forgot-password: must exist
      if (!existing) return badRequest("No account found with this email address");
      return ok({ exists: true }, "Account found");
    }

    // Sign-up: must NOT exist
    if (existing) return badRequest("An account with this email already exists");
    return ok({ exists: false }, "Email is available");
  } catch (err) {
    console.error("[POST /api/v1/registration/check]", err);
    return serverError();
  }
}
