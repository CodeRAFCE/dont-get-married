import { suggestTitle } from "./format";
import type { OnboardingResume, WeddingDetails } from "./types";

/**
 * The step in `?step=` when it is one an existing wedding can resume at.
 * Step 1 creates the wedding, so it is not a resume point.
 */
export function parseResumeStep(
  value: string | string[] | undefined,
): OnboardingResume["step"] | null {
  return value === "2" || value === "3" || value === "4"
    ? (Number(value) as OnboardingResume["step"])
    : null;
}

/** Fills step 1 from the saved wedding, keeping a custom title as written. */
export function detailsFromWedding(wedding: {
  partnerOneName: string;
  partnerTwoName: string;
  title: string;
  weddingDate: string;
  timezone: string;
  location: string | null;
  description: string | null;
}): WeddingDetails {
  return {
    partnerOne: wedding.partnerOneName,
    partnerTwo: wedding.partnerTwoName,
    title: wedding.title,
    titleEdited:
      wedding.title !==
      suggestTitle(wedding.partnerOneName, wedding.partnerTwoName),
    weddingDate: wedding.weddingDate,
    timezone: wedding.timezone,
    location: wedding.location ?? "",
    description: wedding.description ?? "",
  };
}
