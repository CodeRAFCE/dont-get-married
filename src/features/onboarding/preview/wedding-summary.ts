import { formatLongDate } from "@/lib/dates";
import { PREVIEW } from "../copy";
import { daysUntilWedding, effectiveTitle } from "../format";
import type { WeddingDetails } from "../types";

/** Names, title line and countdown as the preview and completion card show them. */
export function weddingSummary(details: WeddingDetails, today: string) {
  const partnerOne = details.partnerOne.trim();
  const partnerTwo = details.partnerTwo.trim();
  const title = effectiveTitle(details).trim() || PREVIEW.titleFallback;
  const date = formatLongDate(details.weddingDate);
  return {
    partnerOne: partnerOne || PREVIEW.partnerOne,
    partnerTwo: partnerTwo || PREVIEW.partnerTwo,
    namesPending: !partnerOne && !partnerTwo,
    line: date ? `${title} · ${date}` : title,
    days: daysUntilWedding(details.weddingDate, today),
    location: details.location.trim(),
  };
}
