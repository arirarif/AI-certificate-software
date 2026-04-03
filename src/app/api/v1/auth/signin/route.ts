import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { signAccessToken, signRefreshToken } from "@/lib/jwt";
import { ok, badRequest, unauthorized, forbidden, notFound, serverError } from "@/lib/api";
import { z } from "zod";

const SigninSchema = z.object({
  user_id: z.string().min(1),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = SigninSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("user_id and password are required");
    }

    const { user_id, password } = parsed.data;

    // Try direct userId match first, then fall back to email lookup
    let login = await db.login.findUnique({
      where: { userId: user_id },
      include: { role: true, registration: true },
    });

    if (!login) {
      // Allow sign-in with email address
      const reg = await db.registration.findFirst({
        where: { email: user_id },
        include: { login: { include: { role: true, registration: true } } },
      });
      login = reg?.login ?? null;
    }

    if (!login) {
      return notFound("User not found");
    }

    if (login.status !== "active") {
      return forbidden("Account is inactive");
    }

    const passwordMatch = await bcrypt.compare(password, login.password);
    if (!passwordMatch) {
      return unauthorized("Incorrect password");
    }

    const name = login.registration?.name ?? login.userId;
    const email = login.registration?.email ?? "";

    const jwtPayload = {
      sub: login.id,
      userId: login.userId,
      roleCode: login.role.code,
      roleName: login.role.name,
      name,
      email,
    };

    const [accessToken, refreshToken] = await Promise.all([
      signAccessToken(jwtPayload),
      signRefreshToken(jwtPayload),
    ]);

    // Record login log
    await db.loginLog.create({
      data: {
        loginId: login.id,
        accessToken,
        refreshToken,
        status: "Signin",
        signinTime: new Date(),
        signoutTime: new Date(Date.now() + 30 * 60 * 1000),
      },
    });

    // Activity log
    await db.activityLog.create({
      data: {
        description: `User ${login.userId} signed in`,
        referenceId: login.id,
        referenceName: "login",
        createdBy: login.userId,
      },
    });

    const response = ok(
      {
        access_token: accessToken,
        refresh_token: refreshToken,
        role_code: login.role.code,
        role_name: login.role.name,
        name,
        email,
      },
      "Sign in successful"
    );

    // Set httpOnly cookies so middleware can verify auth on navigation
    response.cookies.set("access_token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 60, // 30 minutes
    });
    response.cookies.set("refresh_token", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return response;
  } catch (err) {
    console.error("[POST /api/v1/auth/signin]", err);
    return serverError();
  }
}
