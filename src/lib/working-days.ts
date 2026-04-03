/**
 * Pure working-day utilities.
 * These functions operate on plain Date objects and holiday arrays,
 * making them fully unit-testable without a database.
 */

/** Returns true for Saturday (6) or Sunday (0). Uses UTC day to avoid timezone shifts. */
export function isWeekend(date: Date): boolean {
  const day = date.getUTCDay();
  return day === 0 || day === 6;
}

/** Return the UTC "YYYY-MM-DD" string for a Date. */
function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10); // "YYYY-MM-DD" UTC
}

/**
 * Count the number of working days between two dates (inclusive of start,
 * exclusive of end), skipping weekends and optional holiday dates.
 *
 * @param start     First day to count from (inclusive).
 * @param end       Stop counting before this date (exclusive).
 * @param holidays  Array of holiday Dates (or ISO strings) to skip.
 */
export function countWorkingDays(
  start: Date,
  end: Date,
  holidays: (Date | string)[] = []
): number {
  const holidaySet = new Set(
    holidays.map((h) =>
      typeof h === "string" ? h.slice(0, 10) : toDateString(h)
    )
  );

  let count = 0;
  const cursor = new Date(start);
  cursor.setUTCHours(0, 0, 0, 0);
  const endMs = new Date(end).setUTCHours(0, 0, 0, 0);

  while (cursor.getTime() < endMs) {
    if (!isWeekend(cursor) && !holidaySet.has(toDateString(cursor))) {
      count++;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return count;
}

/**
 * Add N working days to a start date, skipping weekends and holidays.
 *
 * @param start     Base date.
 * @param days      Number of working days to advance.
 * @param holidays  Holidays to skip.
 * @returns         The resulting calendar date.
 */
export function addWorkingDays(
  start: Date,
  days: number,
  holidays: (Date | string)[] = []
): Date {
  const holidaySet = new Set(
    holidays.map((h) =>
      typeof h === "string" ? h.slice(0, 10) : toDateString(h)
    )
  );

  let remaining = days;
  const cursor = new Date(start);
  cursor.setUTCHours(0, 0, 0, 0);

  while (remaining > 0) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (!isWeekend(cursor) && !holidaySet.has(toDateString(cursor))) {
      remaining--;
    }
  }

  return new Date(cursor);
}
