import { jwtVerify, SignJWT } from "jose";
import { NextRequest } from "next/server";

const ACCESS_SECRET = new TextEncoder().encode(process.env.AUTH_SECRET!);
const REFRESH_SECRET = new TextEncoder().encode(
  process.env.AUTH_SECRET! + "_refresh"
);

export interface JwtPayload {
  sub: string; // login.id (uuid)
  userId: string; // login.userId  (e.g. "superadmin")
  roleCode: string; // R001 … R005
  roleName: string;
  name: string;
  email: string;
}

// ── Sign ────────────────────────────────────────────────────────────────────

export async function signAccessToken(payload: JwtPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30m")
    .sign(ACCESS_SECRET);
}

export async function signRefreshToken(payload: JwtPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(REFRESH_SECRET);
}

// ── Verify ───────────────────────────────────────────────────────────────────

export async function verifyAccessToken(
  token: string
): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, ACCESS_SECRET);
    return payload as unknown as JwtPayload;
  } catch {
    return null;
  }
}

export async function verifyRefreshToken(
  token: string
): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, REFRESH_SECRET);
    return payload as unknown as JwtPayload;
  } catch {
    return null;
  }
}

// ── Extract from Request ─────────────────────────────────────────────────────

export function extractBearerToken(req: NextRequest): string | null {
  const auth = req.headers.get("authorization");
  if (!auth || !auth.startsWith("Bearer ")) return null;
  return auth.slice(7);
}

export async function getSessionFromRequest(
  req: NextRequest
): Promise<JwtPayload | null> {
  const token = extractBearerToken(req);
  if (!token) return null;
  return verifyAccessToken(token);
}
