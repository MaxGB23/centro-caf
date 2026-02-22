/**
 * Constants for Centralized Timezone Management
 * NOTE: Acámbaro, Guanajuato follows 'America/Mexico_City'.
 * As of recent laws, DST is abolished, so UTC-6 is the permanent standard.
 * We hardcode this offset for server-side stability where creating dynamic TZs might be inconsistent.
 */
// Fixed offset for CDMX post-2022 (no DST).
// Do NOT reuse for other regions or historical dates.
export const TIMEZONE_CDMX = "America/Mexico_City";
export const CDMX_OFFSET = "-06:00";

/**
 * INTERNAL HELPER: Extracts Year, Month (1-12), Day from a date in CDMX timezone.
 * Uses Intl to correctly shift the date before extracting parts.
 */
export const getCDMXParts = (date: Date = new Date()) => {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE_CDMX,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });

  const parts = formatter.format(date).split("/");
  return {
    month: parseInt(parts[0]), // 1-12
    day: parseInt(parts[1]),
    year: parseInt(parts[2]),
  };
};

/**
 * INTERNAL HELPER: Extracts Year, Month (1-12), Day, Hour, and Minute from a date in CDMX timezone.
 * Uses Intl.formatToParts for precise extraction.
 */
export const getCDMXDateTimeParts = (date: Date = new Date()) => {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE_CDMX,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  });

  const formatted = formatter.formatToParts(date);
  const findPart = (type: string) => formatted.find(p => p.type === type)?.value;

  return {
    month: parseInt(findPart("month") || "0"), // 1-12
    day: parseInt(findPart("day") || "0"),
    year: parseInt(findPart("year") || "0"),
    hour: parseInt(findPart("hour") || "0"),
    minute: parseInt(findPart("minute") || "0"),
  };
};

/**
 * Returns the current date in YYYY-MM-DD format based on BROWSER LOCAL time.
 * Use this for <input type="date"> default values in the UI.
 * Avoids new Date().toISOString() which creates timezone issues (off-by-one).
 */
export const getBrowserLocalInputValue = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/**
 * Parses a YYYY-MM-DD string to a Date object at UTC Midnight.
 * Use for "Date Only" fields (Packages, Payments) where exact date matters
 * and we display using formatUTCDate (UTC timezone).
 */
export const parseDateOnly = (dateString: string) => {
  // Appending T00:00:00Z makes it explicit UTC
  // Handling empty strings or invalid formats should be done by schema/caller
  return new Date(`${dateString}T00:00:00Z`);
};

/**
 * Parses a YYYY-MM-DD string as a BROWSER LOCAL midnight Date.
 * Use this ONLY in Client Components when you explicitly want the local user's start of day.
 * WARNING: Result depends on the user's system clock/timezone.
 */
export const parseBrowserLocalMidnight = (dateString: string) => {
  const [y, m, d] = dateString.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/**
 * Formats a Date object to YYYY-MM-DD string using LOCAL time.
 * Use this when populating <input type="date"> from an existing Date object.
 */
export const formatToLocalInputDate = (date: Date | string) => {
  const d = typeof date === "string" ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/**
 * Formats a Date object to YYYY-MM-DD string using UTC time.
 * Use this when editing "Date Only" fields (Packages, Payments)
 * where the DB value represents UTC Midnight.
 */
export const formatToUTCInputDate = (date: Date | string) => {
  const d = typeof date === "string" ? new Date(date) : date;
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/**
 * Returns the start and end Date objects for "Today" in CDMX (UTC-6).
 * Used for server-side filtering of "Today's" events.
 */
export const getCDMXDailyRange = () => {
  const { year, month, day } = getCDMXParts();
  const isoDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  // Construct range using fixed offset
  const start = new Date(`${isoDate}T00:00:00${CDMX_OFFSET}`);
  const end = new Date(`${isoDate}T23:59:59.999${CDMX_OFFSET}`);

  return { start, end };
};

/**
 * Calculates start and end dates for metrics based on CDMX Timezone logic.
 *
 * Logic:
 * 1. Determines "Current Month" by checking what month it is in CDMX right now.
 * 2. Returns start/end Dates compatible with DB "Date-Only" fields (UTC Midnight).
 *
 * Example:
 * CDMX Time: Jan 31st 22:00 -> Month is January.
 * Range: Jan 1st 00:00 UTC -> Jan 31st 23:59:59 UTC
 */
export const getCDMXMonthRange = () => {
  const { year, month } = getCDMXParts();

  // Construct UTC range for the entire month
  // Note: Month in Date constructor is 0-indexed
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
  // End of month: Day 0 of next month gives last day of current
  const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  return { start, end };
};

/**
 * Similar to above, but returns the range for the last 3 months (inclusive of current).
 * Example: If CDMX is in January, returns start of November -> end of January.
 */
export const getCDMXLast3MonthsRange = () => {
  const { year, month } = getCDMXParts();

  // Go back 2 months from current (total 3)
  // Logic: If current is Jan (1), 2 months back is Nov (11) of prev year.
  // Date.UTC handles negative months automatically: (month - 1) - 2 => month - 3

  const start = new Date(Date.UTC(year, month - 3, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  return { start, end };
};

/**
 * Calculates the ISO week number (1-53).
 * Week 1 is the week with the first Thursday of the year.
 */
export const getISOWeek = (date: Date) => {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
};

/**
 * Creates a UTC end-of-day timestamp from a given local start date.
 * Useful for filtering pure UTC fields (payments) where we want to exclude
 * "tomorrow's" UTC hours that might be part of the local current day.
 */
export const getUTCEndOfDayFromLocalStart = (localStartDate: Date) => {
  const utcEndOfDay = new Date(localStartDate);
  utcEndOfDay.setUTCHours(23, 59, 59, 999);
  return utcEndOfDay;
};

/**
 * Returns the current day of the month (1-31) in CDMX timezone.
 * Use for simple daily logic (like quotes) that should sync with local users.
 */
export const getCDMXCurrentDay = () => {
  const { day } = getCDMXParts();
  return day;
};

/**
 * Combines a YYYY-MM-DD string and HH:mm string (CDMX Time) into a UTC Date object.
 * Logic: "2024-01-20" + "10:00" (CDMX) -> 2024-01-20T16:00:00Z (UTC)
 */
export const parseCDMXToUTC = (dateStr: string, timeStr: string) => {
  // We use this strict offset instead of dynamic lookup for simplicity and stability in this region.
  return new Date(`${dateStr}T${timeStr}:00${CDMX_OFFSET}`);
};

/**
 * Formats a Date object for HTML time input (HH:mm) in CDMX timezone.
 * Previously known as formatSessionTimeInput in format.ts
 */
export const formatToLocalInputTime = (date: Date | string | null) => {
  if (!date) return "00:00";
  // Note: we use hour12: false and slice(0, 5) to get HH:mm
  return new Date(date)
    .toLocaleTimeString("es-MX", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: TIMEZONE_CDMX,
    })
    .slice(0, 5);
};

/**
 * Formats a Date object for HTML time input (HH:mm) in CDMX timezone,
 * rounding the time to the nearest block of 1 hour (e.g., 11:12 -> 11:00, 11:45 -> 12:00).
 * Useful for prepopulating session creation forms with clean default times.
 */
export const formatToRoundedLocalInputTime = (date: Date | string | null) => {
  if (!date) return "00:00";

  const timeStr = formatToLocalInputTime(date);
  let [hour, minute] = timeStr.split(":").map(Number);

  if (minute >= 30) {
    hour = (hour + 1) % 24;
  }
  minute = 0;

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
};

/**
 * Checks if a session date is in the past compared to specific reference or Now (CDMX aware).
 * Logic based on ABSOLUTE TIMESTAMPS.
 * If 22:00 UTC > 21:59 UTC, it is overdue, regardless of where the server is.
 */
// DEPRECATED: Use isPastDate instead.
export const isSessionOverdue = (sessionDate: Date) => {
  return sessionDate.getTime() < Date.now();
};

/**
 * General helper to check if a date is in the past (Absolute comparison).
 */
export const isPastDate = (date: Date) => {
  return date.getTime() < Date.now();
};

/**
 * Checks if a date is "Today" or in the past, based on the USER'S LOCAL BROWSER time.
 * This is used for Client Component UI logic (e.g., enabling "Attendance" buttons).
 *
 * @param date The date to check
 */
export const isBrowserLocalTodayOrPast = (date: Date) => {
  const now = new Date();
  // Check if date is strictly in the past (before now)
  if (date < now) return true;
  // Check if it's the same day (for future times today) based on Browser Local Time
  return (
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  );
};
