import "server-only";
import { addYears, todayInTimeZone } from "@/lib/dates";
import { validationError } from "@/lib/http/responses";
import { WEDDING_DATE_MAX_YEARS } from "../constants";

/**
 * The main date runs from today, counted in the wedding's own time zone, up to
 * five years ahead. Throws `422` on the date field otherwise.
 */
export function assertWeddingDateInRange(date: string, timezone: string) {
  const today = todayInTimeZone(timezone);
  if (date < today) {
    throw validationError({ weddingDate: "Choose a date from today onwards." });
  }
  if (date > addYears(today, WEDDING_DATE_MAX_YEARS)) {
    throw validationError({
      weddingDate: "Choose a date within the next five years.",
    });
  }
}
