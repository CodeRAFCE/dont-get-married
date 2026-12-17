import { TITLE_MAX_LENGTH } from "./constants";

/**
 * "Ananya & Kabir’s Wedding", or "" until both names are filled in. Cut to
 * the title limit, without an ellipsis, so very long names still give a valid
 * title.
 */
export function defaultWeddingTitle(partnerOne: string, partnerTwo: string) {
  const a = partnerOne.trim();
  const b = partnerTwo.trim();
  const title = a && b ? `${a} & ${b}’s Wedding` : "";
  if (title.length <= TITLE_MAX_LENGTH) return title;
  return title.slice(0, TITLE_MAX_LENGTH).trimEnd();
}

/** "Ananya & Kabir", how invitations name the couple. */
export function coupleLabel(wedding: {
  partnerOneName: string;
  partnerTwoName: string;
}) {
  return `${wedding.partnerOneName} & ${wedding.partnerTwoName}`;
}
