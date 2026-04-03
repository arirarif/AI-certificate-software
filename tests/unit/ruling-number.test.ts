import { describe, it, expect } from "vitest";
import {
  formatRulingNumber,
  parseRulingNumber,
  isValidRulingNumber,
  nextRulingNumber,
} from "../../src/lib/ruling-number";

describe("formatRulingNumber", () => {
  it("formats with 4-digit padding", () => {
    expect(formatRulingNumber(2026, 1)).toBe("CERT/2026/0001");
  });

  it("formats larger sequence without truncation", () => {
    expect(formatRulingNumber(2026, 999)).toBe("CERT/2026/0999");
    expect(formatRulingNumber(2026, 10000)).toBe("CERT/2026/10000");
  });

  it("throws for invalid year", () => {
    expect(() => formatRulingNumber(1999, 1)).toThrow(RangeError);
    expect(() => formatRulingNumber(10000, 1)).toThrow(RangeError);
  });

  it("throws for non-positive sequence", () => {
    expect(() => formatRulingNumber(2026, 0)).toThrow(RangeError);
    expect(() => formatRulingNumber(2026, -1)).toThrow(RangeError);
  });
});

describe("parseRulingNumber", () => {
  it("parses a valid ruling number", () => {
    expect(parseRulingNumber("CERT/2026/0001")).toEqual({ year: 2026, seq: 1 });
    expect(parseRulingNumber("CERT/2026/0999")).toEqual({ year: 2026, seq: 999 });
  });

  it("returns null for invalid formats", () => {
    expect(parseRulingNumber("ARDS-2026-0001")).toBeNull();
    expect(parseRulingNumber("CERT/26/0001")).toBeNull();
    expect(parseRulingNumber("")).toBeNull();
    expect(parseRulingNumber("CERT/2026/")).toBeNull();
  });
});

describe("isValidRulingNumber", () => {
  it("returns true for valid format", () => {
    expect(isValidRulingNumber("CERT/2026/0001")).toBe(true);
    expect(isValidRulingNumber("CERT/2025/1234")).toBe(true);
  });

  it("returns false for invalid format", () => {
    expect(isValidRulingNumber("CERT/2026/001")).toBe(false); // only 3 digits
    expect(isValidRulingNumber("ad/2026/0001")).toBe(false); // lowercase
    expect(isValidRulingNumber("AD-2026-0001")).toBe(false);
  });
});

describe("nextRulingNumber", () => {
  it("starts at 0001 when no prior rulings exist (currentMax = 0)", () => {
    expect(nextRulingNumber(2026, 0)).toBe("CERT/2026/0001");
  });

  it("increments from previous max", () => {
    expect(nextRulingNumber(2026, 42)).toBe("CERT/2026/0043");
  });

  it("handles year rollover (new year always resets to currentMax provided)", () => {
    // Caller is responsible for passing 0 at start of new year
    expect(nextRulingNumber(2027, 0)).toBe("CERT/2027/0001");
  });

  it("increments beyond 9999 without truncation", () => {
    expect(nextRulingNumber(2026, 9999)).toBe("CERT/2026/10000");
  });
});
