import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { requireAuth, ok, badRequest, unauthorized, serverError } from "@/lib/api";
import { z } from "zod";

const VerifyPasswordSchema = z.object({
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(req);
    if ("status" in session) return session;

    const body = await req.json().catch(() => null);
    const parsed = VerifyPasswordSchema.safeParse(body);
    if (!parsed.success) return badRequest("password is required");

    const login = await db.login.findUnique({ where: { id: session.sub } });
    if (!login) return unauthorized();

    const match = await bcrypt.compare(parsed.data.password, login.password);
    if (!match) return unauthorized("Incorrect password");

    return ok({ verified: true }, "Password verified");
  } catch (err) {
    console.error("[POST /api/v1/users/verify-password]", err);
    return serverError();
  }
}
