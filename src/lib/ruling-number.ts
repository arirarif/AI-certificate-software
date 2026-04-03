/**
 * Certificate number utilities.
 *
 * Format: CERT/{year}/{seq:04d}   e.g. CERT/2026/0001
 */

const RULING_REGEX = /^CERT\/([\d]{4})\/([\d]{4,})$/;

/**
 * Format a ruling number from year and sequence integer.
 *
 * @param year  4-digit year, e.g. 2026.
 * @param seq   Positive integer sequence number.
 * @returns     Formatted ruling number string.
 */
export function formatRulingNumber(year: number, seq: number): string {
  if (!Number.isInteger(year) || year < 2000 || year > 9999) {
    throw new RangeError(`Invalid year: ${year}`);
  }
  if (!Number.isInteger(seq) || seq < 1) {
    throw new RangeError(`Sequence must be a positive integer, got: ${seq}`);
  }
  return `CERT/${year}/${String(seq).padStart(4, "0")}`;
}

/**
 * Parse a ruling number string into its year and sequence components.
 *
 * @returns { year, seq } or null if the format is invalid.
 */
export function parseRulingNumber(
  rulingNo: string
): { year: number; seq: number } | null {
  const match = RULING_REGEX.exec(rulingNo);
  if (!match) return null;
  return { year: parseInt(match[1], 10), seq: parseInt(match[2], 10) };
}

/**
 * Validate that a string is a correctly-formatted ruling number.
 */
export function isValidRulingNumber(rulingNo: string): boolean {
  return RULING_REGEX.test(rulingNo);
}

/**
 * Given the last ruling number for a year, return the next one.
 * If no previous ruling exists for that year, starts at 1.
 *
 * @param year         The target year.
 * @param currentMax   The highest sequence issued so far (0 if none).
 */
export function nextRulingNumber(year: number, currentMax: number): string {
  return formatRulingNumber(year, currentMax + 1);
}
