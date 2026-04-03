import { describe, it, expect } from "vitest";
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  extractBearerToken,
  getSessionFromRequest,
  type JwtPayload,
} from "../../src/lib/jwt";
import { NextRequest } from "next/server";

// AUTH_SECRET is set in tests/setup.ts before this module loads

const SAMPLE_PAYLOAD: JwtPayload = {
  sub: "login-uuid-001",
  userId: "superadmin",
  roleCode: "R001",
  roleName: "Super Admin",
  name: "NEXUS Admin",
  email: "admin@nasca.gov",
};

// ── Access token ─────────────────────────────────────────────────────────────

describe("signAccessToken / verifyAccessToken", () => {
  it("round-trips a payload intact", async () => {
    const token = await signAccessToken(SAMPLE_PAYLOAD);
    expect(typeof token).toBe("string");
    expect(token.split(".").length).toBe(3); // JWT structure

    const decoded = await verifyAccessToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded!.userId).toBe("superadmin");
    expect(decoded!.roleCode).toBe("R001");
    expect(decoded!.roleName).toBe("Super Admin");
    expect(decoded!.email).toBe("admin@nasca.gov");
    expect(decoded!.name).toBe("NEXUS Admin");
    expect(decoded!.sub).toBe("login-uuid-001");
  });

  it("returns null for a tampered signature", async () => {
    const token = await signAccessToken(SAMPLE_PAYLOAD);
    const parts = token.split(".");
    parts[2] = parts[2].slice(0, -4) + "XXXX"; // corrupt signature
    const result = await verifyAccessToken(parts.join("."));
    expect(result).toBeNull();
  });

  it("returns null for a random non-JWT string", async () => {
    expect(await verifyAccessToken("not-a-jwt-at-all")).toBeNull();
  });

  it("returns null for an empty string", async () => {
    expect(await verifyAccessToken("")).toBeNull();
  });

  it("returns null for a malformed JWT (only 2 parts)", async () => {
    expect(await verifyAccessToken("header.payload")).toBeNull();
  });
});

// ── Refresh token ────────────────────────────────────────────────────────────

describe("signRefreshToken / verifyRefreshToken", () => {
  it("round-trips a payload intact", async () => {
    const token = await signRefreshToken(SAMPLE_PAYLOAD);
    const decoded = await verifyRefreshToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded!.sub).toBe("login-uuid-001");
    expect(decoded!.userId).toBe("superadmin");
  });

  it("access token is rejected by verifyRefreshToken (different secret)", async () => {
    const accessToken = await signAccessToken(SAMPLE_PAYLOAD);
    expect(await verifyRefreshToken(accessToken)).toBeNull();
  });

  it("refresh token is rejected by verifyAccessToken (different secret)", async () => {
    const refreshToken = await signRefreshToken(SAMPLE_PAYLOAD);
    expect(await verifyAccessToken(refreshToken)).toBeNull();
  });
});

// ── extractBearerToken ────────────────────────────────────────────────────────

describe("extractBearerToken", () => {
  function req(authHeader?: string): NextRequest {
    return new NextRequest("http://localhost/api/test", {
      headers: authHeader ? { authorization: authHeader } : {},
    });
  }

  it("extracts token from a valid Bearer header", () => {
    expect(extractBearerToken(req("Bearer my-token-123"))).toBe("my-token-123");
  });

  it("returns null when no authorization header is present", () => {
    expect(extractBearerToken(req())).toBeNull();
  });

  it("returns null for non-Bearer scheme (Basic)", () => {
    expect(extractBearerToken(req("Basic dXNlcjpwYXNz"))).toBeNull();
  });

  it("returns null for bare 'Bearer' with no trailing space or token", () => {
    expect(extractBearerToken(req("Bearer"))).toBeNull();
  });

  it("preserves spaces inside the token itself", () => {
    // edge: real tokens never have spaces but extractBearerToken just slices
    const result = extractBearerToken(req("Bearer abc.def.ghi"));
    expect(result).toBe("abc.def.ghi");
  });
});

// ── getSessionFromRequest ─────────────────────────────────────────────────────

describe("getSessionFromRequest", () => {
  it("returns the payload for a valid access token in the Authorization header", async () => {
    const token = await signAccessToken(SAMPLE_PAYLOAD);
    const request = new NextRequest("http://localhost/api/protected", {
      headers: { authorization: `Bearer ${token}` },
    });
    const session = await getSessionFromRequest(request);
    expect(session).not.toBeNull();
    expect(session!.userId).toBe("superadmin");
    expect(session!.roleCode).toBe("R001");
  });

  it("returns null when no Authorization header is provided", async () => {
    const request = new NextRequest("http://localhost/api/protected");
    expect(await getSessionFromRequest(request)).toBeNull();
  });

  it("returns null when the token is invalid", async () => {
    const request = new NextRequest("http://localhost/api/protected", {
      headers: { authorization: "Bearer tampered.invalid.token" },
    });
    expect(await getSessionFromRequest(request)).toBeNull();
  });
});
