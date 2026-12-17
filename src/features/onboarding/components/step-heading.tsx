import type { StepNumber } from "../constants";
import { STEP_HEADINGS } from "../copy";
import shared from "../onboarding.module.css";

/** Kicker, display heading with its italic accent, and lead for a step. */
export function StepHeading({ step, id }: { step: StepNumber; id: string }) {
  const copy = STEP_HEADINGS[step];
  return (
    <>
      <p className={shared.kicker}>{copy.kicker}</p>
      <h1 className={shared.heading} id={id}>
        {copy.title} <em>{copy.accent}</em>
        {copy.after && ` ${copy.after}`}
      </h1>
      <p className={shared.lead}>{copy.lead}</p>
    </>
  );
}
