import { describe, it, expect } from "vitest";
import { countWorkingDays, addWorkingDays, isWeekend } from "../../src/lib/working-days";

describe("isWeekend", () => {
  it("returns true for Sunday", () => {
    expect(isWeekend(new Date("2024-01-07"))).toBe(true); // Sunday
  });
  it("returns true for Saturday", () => {
    expect(isWeekend(new Date("2024-01-06"))).toBe(true); // Saturday
  });
  it("returns false for a weekday", () => {
    expect(isWeekend(new Date("2024-01-08"))).toBe(false); // Monday
  });
});

describe("countWorkingDays", () => {
  it("counts 5 working days in a normal week Mon–Fri (Sat+Sun excluded)", () => {
    // 2024-01-08 Mon → 2024-01-13 Sat  (exclusive end)
    expect(
      countWorkingDays(new Date("2024-01-08"), new Date("2024-01-13"))
    ).toBe(5);
  });

  it("skips a declared holiday", () => {
    // Mon–Fri minus one holiday = 4 working days
    expect(
      countWorkingDays(
        new Date("2024-01-08"),
        new Date("2024-01-13"),
        ["2024-01-10"] // Wednesday is a holiday
      )
    ).toBe(4);
  });

  it("skips multiple holidays", () => {
    expect(
      countWorkingDays(
        new Date("2024-01-08"),
        new Date("2024-01-13"),
        ["2024-01-08", "2024-01-09"] // Mon + Tue off
      )
    ).toBe(3);
  });

  it("returns 0 for same start and end date", () => {
    expect(
      countWorkingDays(new Date("2024-01-08"), new Date("2024-01-08"))
    ).toBe(0);
  });

  it("returns 0 for a weekend-only range", () => {
    expect(
      countWorkingDays(new Date("2024-01-06"), new Date("2024-01-08"))
    ).toBe(0);
  });

  it("accepts Date objects for holidays", () => {
    expect(
      countWorkingDays(
        new Date("2024-01-08"),
        new Date("2024-01-13"),
        [new Date("2024-01-10")]
      )
    ).toBe(4);
  });
});

describe("addWorkingDays", () => {
  it("adds 7 working days, skipping the weekend", () => {
    // Starting Monday 2024-01-08, +7 working days = Monday 2024-01-22
    // (Mon-Fri wk1 = 5 days, Mon-Tue wk2 = 2 days → 7 total, lands on Tue 2024-01-16)
    // Actually: Mon 8 +1=Tue 9 +2=Wed 10 +3=Thu 11 +4=Fri 12 → skip Sat 13, Sun 14 →
    // +5=Mon 15 +6=Tue 16 +7=Wed 17
    const result = addWorkingDays(new Date("2024-01-08"), 7);
    expect(result.toISOString().slice(0, 10)).toBe("2024-01-17");
  });

  it("adds 1 working day from Friday — lands on Monday", () => {
    const result = addWorkingDays(new Date("2024-01-12"), 1); // Fri → Mon
    expect(result.toISOString().slice(0, 10)).toBe("2024-01-15");
  });

  it("skips holidays when adding working days", () => {
    // Monday Jan 8, +1 working day, but Tue Jan 9 is holiday → lands Wed Jan 10
    const result = addWorkingDays(new Date("2024-01-08"), 1, ["2024-01-09"]);
    expect(result.toISOString().slice(0, 10)).toBe("2024-01-10");
  });

  it("adds 45 working days (deadline scenario)", () => {
    // 45 working days from 2024-01-08 (Mon)
    // 45 days / 5 per week = 9 full weeks = 63 calendar days
    // 2024-01-08 + 63 - 3 = approx 2024-03-11
    const result = addWorkingDays(new Date("2024-01-08"), 45);
    // Just verify it's 45 working days ahead
    const working = countWorkingDays(new Date("2024-01-09"), // one day after start
      new Date(result.getTime() + 86_400_000) // inclusive of result
    );
    expect(working).toBe(45);
  });
});
