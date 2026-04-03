import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest, JwtPayload } from "./jwt";

export type ApiResponse<T = unknown> = {
  success: boolean;
  code: number;
  message: string;
  data?: T;
};

export function ok<T>(data: T, message = "Success", code = 200): NextResponse {
  return NextResponse.json(
    { success: true, code, message, data } satisfies ApiResponse<T>,
    { status: code }
  );
}

export function created<T>(data: T, message = "Created"): NextResponse {
  return NextResponse.json(
    { success: true, code: 201, message, data } satisfies ApiResponse<T>,
    { status: 201 }
  );
}

export function badRequest(message: string): NextResponse {
  return NextResponse.json(
    { success: false, code: 400, message } satisfies ApiResponse,
    { status: 400 }
  );
}

export function unauthorized(message = "Unauthorized"): NextResponse {
  return NextResponse.json(
    { success: false, code: 401, message } satisfies ApiResponse,
    { status: 401 }
  );
}

export function forbidden(message = "Forbidden"): NextResponse {
  return NextResponse.json(
    { success: false, code: 403, message } satisfies ApiResponse,
    { status: 403 }
  );
}

export function notFound(message = "Not found"): NextResponse {
  return NextResponse.json(
    { success: false, code: 404, message } satisfies ApiResponse,
    { status: 404 }
  );
}

export function tooManyRequests(message = "Too many attempts"): NextResponse {
  return NextResponse.json(
    { success: false, code: 429, message } satisfies ApiResponse,
    { status: 429 }
  );
}

export function serverError(message = "Internal server error"): NextResponse {
  return NextResponse.json(
    { success: false, code: 500, message } satisfies ApiResponse,
    { status: 500 }
  );
}

// ── Auth helpers ─────────────────────────────────────────────────────────────

export async function requireAuth(
  req: NextRequest
): Promise<JwtPayload | NextResponse> {
  const session = await getSessionFromRequest(req);
  if (!session) return unauthorized();
  return session;
}

export async function requireRole(
  req: NextRequest,
  roles: string[]
): Promise<JwtPayload | NextResponse> {
  const session = await getSessionFromRequest(req);
  if (!session) return unauthorized();
  if (!roles.includes(session.roleCode)) return forbidden();
  return session;
}
