import type { ISODate } from "@/types/domain";

const MS_PER_DAY = 86_400_000;

/** Returns today's local calendar date as YYYY-MM-DD (timezone-safe). */
export function getTodayIsoDate(now: Date = new Date()): ISODate {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Parses YYYY-MM-DD into UTC midnight epoch ms so DST never causes off-by-one errors. */
export function isoDateToUtcMs(date: ISODate): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** Converts UTC midnight epoch ms back to YYYY-MM-DD. */
export function utcMsToIsoDate(ms: number): ISODate {
  const dt = new Date(ms);
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const day = String(dt.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Exact integer calendar-day difference: end - start. */
export function diffDays(start: ISODate, end: ISODate): number {
  return Math.round((isoDateToUtcMs(end) - isoDateToUtcMs(start)) / MS_PER_DAY);
}

/** Adds n calendar days (positive or negative) to YYYY-MM-DD safely across DST. */
export function addDays(date: ISODate, days: number): ISODate {
  return utcMsToIsoDate(isoDateToUtcMs(date) + days * MS_PER_DAY);
}

/** Returns inclusive list of YYYY-MM-DD strings between start and end. */
export function enumerateDateRange(start: ISODate, end: ISODate): ISODate[] {
  const total = diffDays(start, end);
  if (total < 0) return [];
  const result: ISODate[] = [];
  for (let i = 0; i <= total; i++) {
    result.push(addDays(start, i));
  }
  return result;
}

/** Formats YYYY-MM-DD cleanly for human display without timezone shift. */
export function formatDisplayDate(
  date: ISODate,
  options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  }
): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(dt);
}

/** Computes overnight-safe sleep duration in minutes from HH:mm bedtime & wakeTime. */
export function calculateSleepDurationMinutes(
  bedtime: string,
  wakeTime: string
): number | null {
  const bedMatch = /^(\d{2}):(\d{2})$/.exec(bedtime);
  const wakeMatch = /^(\d{2}):(\d{2})$/.exec(wakeTime);
  if (!bedMatch || !wakeMatch) return null;

  const bedMinutes = Number(bedMatch[1]) * 60 + Number(bedMatch[2]);
  const wakeMinutes = Number(wakeMatch[1]) * 60 + Number(wakeMatch[2]);
  let diff = wakeMinutes - bedMinutes;
  if (diff <= 0) {
    diff += 24 * 60;
  }
  return diff;
}

export function formatMinutesAsHours(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}
