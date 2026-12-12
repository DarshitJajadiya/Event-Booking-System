/**
 * Strict ISO 8601 date parsing. `new Date()` alone is too lenient: it accepts
 * strings like "1" and silently rolls "2027-02-30" over to March.
 */
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})$/;

/** True if year/month/day name a real calendar day. */
function isRealDay(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * Parses "YYYY-MM-DD" (midnight UTC) or "YYYY-MM-DDTHH:mm[:ss[.sss]]" with a
 * timezone (Z or +hh:mm). A timezone is required on date-times so a time is
 * never interpreted in the server's local zone.
 * @returns {{ date: Date, dateOnly: boolean } | null} null when invalid
 */
function parseIsoDate(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  const match = DATE_PATTERN.exec(text) || DATE_TIME_PATTERN.exec(text);
  if (!match) return null;

  const [year, month, day] = match.slice(1, 4).map(Number);
  const date = new Date(text);
  if (!isRealDay(year, month, day) || Number.isNaN(date.getTime())) return null;

  return { date, dateOnly: DATE_PATTERN.test(text) };
}

module.exports = { parseIsoDate };
