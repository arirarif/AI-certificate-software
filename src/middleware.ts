import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken } from "@/lib/jwt";

const PUBLIC_PATHS = [
  "/",
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/new-password",
  "/rulings",
  "/instructions",
  "/api/v1/rulings",
];

const ROLE_HOME: Record<string, string> = {
  R001: "/dashboard/admin/users",
  R002: "/dashboard/admin/users",
  R003: "/dashboard/receiver",
  R004: "/dashboard/approver",
  R005: "/dashboard/applications",
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public paths and API routes
  if (
    PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/")) ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/favicon")
  ) {
    return NextResponse.next();
  }

  // Protect /dashboard/*
  if (pathname.startsWith("/dashboard")) {
    const token =
      req.cookies.get("access_token")?.value ??
      req.headers.get("authorization")?.replace("Bearer ", "");

    if (!token) {
      return NextResponse.redirect(new URL("/sign-in", req.url));
    }

    const session = await verifyAccessToken(token);
    if (!session) {
      const response = NextResponse.redirect(new URL("/sign-in", req.url));
      response.cookies.delete("access_token");
      return response;
    }

    // Role-based path protection
    if (pathname.startsWith("/dashboard/admin") && !["R001", "R002"].includes(session.roleCode)) {
      const home = ROLE_HOME[session.roleCode] ?? "/dashboard";
      return NextResponse.redirect(new URL(home, req.url));
    }

    if (pathname.startsWith("/dashboard/receiver") && session.roleCode !== "R003") {
      const home = ROLE_HOME[session.roleCode] ?? "/dashboard";
      return NextResponse.redirect(new URL(home, req.url));
    }

    if (
      pathname.startsWith("/dashboard/approver") &&
      !["R001", "R002", "R004"].includes(session.roleCode)
    ) {
      const home = ROLE_HOME[session.roleCode] ?? "/dashboard";
      return NextResponse.redirect(new URL(home, req.url));
    }

    if (
      pathname.startsWith("/dashboard/applications") &&
      !["R001", "R002", "R005"].includes(session.roleCode)
    ) {
      const home = ROLE_HOME[session.roleCode] ?? "/dashboard";
      return NextResponse.redirect(new URL(home, req.url));
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
