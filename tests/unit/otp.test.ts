import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateOtp } from "../../src/lib/otp";

// ---- Pure function tests (no DB) ----

describe("generateOtp", () => {
  it("generates a 6-digit string", () => {
    const otp = generateOtp();
    expect(otp).toMatch(/^\d{6}$/);
  });

  it("generates values in the range 100000–999999", () => {
    for (let i = 0; i < 50; i++) {
      const val = parseInt(generateOtp(), 10);
      expect(val).toBeGreaterThanOrEqual(100000);
      expect(val).toBeLessThanOrEqual(999999);
    }
  });

  it("produces different codes across calls (no fixed seed)", () => {
    const samples = new Set(Array.from({ length: 20 }, () => generateOtp()));
    // With 900000 possible values, 20 unique codes is virtually guaranteed
    expect(samples.size).toBeGreaterThan(1);
  });
});

// ---- Brute-force lockout logic (pure, mocking the DB layer) ----
//
// verifyOtp calls db.otp.findUnique / db.otp.update — we mock the db module
// so the logic can be tested in isolation.

vi.mock("../../src/lib/db", () => ({
  db: {
    otp: {
      findUnique: vi.fn(),
      update: vi.fn().mockResolvedValue({}),
    },
  },
}));

import { verifyOtp } from "../../src/lib/otp";
import { db } from "../../src/lib/db";

const mockedOtp = db.otp as unknown as {
  findUnique: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
};

function makeOtpRecord(overrides: Partial<{
  id: string;
  code: string;
  status: string;
  attempts: number;
  expiresAt: Date;
}> = {}) {
  return {
    id: "otp-1",
    code: "123456",
    status: "active",
    attempts: 0,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000), // valid for 10 min
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedOtp.update.mockResolvedValue({});
});

describe("verifyOtp — brute force lockout", () => {
  it("succeeds with correct code on first attempt", async () => {
    mockedOtp.findUnique.mockResolvedValue(makeOtpRecord());
    const result = await verifyOtp("otp-1", "123456");
    expect(result.success).toBe(true);
  });

  it("fails with incorrect code and returns remaining attempts", async () => {
    mockedOtp.findUnique.mockResolvedValue(makeOtpRecord({ attempts: 0 }));
    const result = await verifyOtp("otp-1", "000000");
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/4 attempt/);
  });

  it("locks out (expires) when attempts reach 5", async () => {
    mockedOtp.findUnique.mockResolvedValue(makeOtpRecord({ attempts: 5 }));
    const result = await verifyOtp("otp-1", "000000");
    expect(result.success).toBe(false);
    expect(result.error).toBe("Too many attempts");
    // Should mark the record expired
    expect(mockedOtp.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { status: "expired" },
      })
    );
  });

  it("reports correct remaining count at 3 prior failed attempts", async () => {
    mockedOtp.findUnique.mockResolvedValue(makeOtpRecord({ attempts: 3 }));
    const result = await verifyOtp("otp-1", "wrong");
    expect(result.success).toBe(false);
    // 4 - attempts(3) = 1 remaining
    expect(result.error).toMatch(/1 attempt/);
  });

  it("rejects expired OTP regardless of correct code", async () => {
    mockedOtp.findUnique.mockResolvedValue(
      makeOtpRecord({ expiresAt: new Date(Date.now() - 1000) })
    );
    const result = await verifyOtp("otp-1", "123456");
    expect(result.success).toBe(false);
    expect(result.error).toBe("OTP has expired");
  });

  it("rejects already-used (non-active) OTP", async () => {
    mockedOtp.findUnique.mockResolvedValue(makeOtpRecord({ status: "verified" }));
    const result = await verifyOtp("otp-1", "123456");
    expect(result.success).toBe(false);
    expect(result.error).toBe("OTP not found or already used");
  });

  it("rejects non-existent OTP", async () => {
    mockedOtp.findUnique.mockResolvedValue(null);
    const result = await verifyOtp("ghost-id", "123456");
    expect(result.success).toBe(false);
    expect(result.error).toBe("OTP not found or already used");
  });
});
