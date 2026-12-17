/**
 * Calendar-date helpers for dates stored as `YYYY-MM-DD`, such as the wedding
 * date. Formatting is done by hand, not with `Intl`, so the server and the
 * browser always print the same text.
 */

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

function partsOf(iso: string) {
  const match = ISO_DATE.exec(iso);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 ? date : null;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function isIsoDate(value: string) {
  return partsOf(value) !== null;
}

/** Today's date on this device's clock, as `YYYY-MM-DD`. */
export function localToday(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Today's date in an IANA time zone, as `YYYY-MM-DD`. */
export function todayInTimeZone(timeZone: string, now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const get = (type: string) =>
      parts.find((part) => part.type === type)?.value ?? "";
    return `${get("year")}-${get("month")}-${get("day")}`;
  } catch {
    return localToday(now);
  }
}

/** The same calendar date `years` later (29 Feb falls back to 28 Feb). */
export function addYears(iso: string, years: number) {
  const date = partsOf(iso);
  if (!date) return iso;
  const year = date.getUTCFullYear() + years;
  const month = date.getUTCMonth();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return `${year}-${pad(month + 1)}-${pad(Math.min(date.getUTCDate(), lastDay))}`;
}

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: string, to: string) {
  const a = partsOf(from);
  const b = partsOf(to);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / DAY_MS);
}

/** "Sunday, 14 February 2027" */
export function formatLongDate(iso: string) {
  const date = partsOf(iso);
  if (!date) return "";
  return `${WEEKDAYS[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** "14 Feb 2027" */
export function formatShortDate(iso: string) {
  const date = partsOf(iso);
  if (!date) return "";
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()].slice(0, 3)} ${date.getUTCFullYear()}`;
}
