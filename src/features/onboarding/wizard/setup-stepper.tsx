import { Check } from "lucide-react";
import { STEPS, type StepNumber } from "../constants";
import { STEP_NAMES, stepAriaLabel } from "../copy";
import type { WizardStep } from "../hooks/use-setup-wizard";
import styles from "./setup-stepper.module.css";

type SetupStepperProps = {
  step: WizardStep;
  maxStep: StepNumber;
  created: boolean;
  skipped: StepNumber[];
  busy: boolean;
  onGo: (step: StepNumber) => void;
};

/** Four numbered steps. Reached steps open once the wedding exists. */
export function SetupStepper({
  step,
  maxStep,
  created,
  skipped,
  busy,
  onGo,
}: SetupStepperProps) {
  return (
    <nav aria-label="Setup progress">
      <ol className={styles.steps}>
        {STEPS.map((n) => {
          const current = step === n;
          const isSkipped = skipped.includes(n) && !current;
          const done =
            !current &&
            !isSkipped &&
            (n === 1 ? created : n < maxStep || step === "done");
          const state = done
            ? "done"
            : isSkipped
              ? "skipped"
              : current
                ? "current"
                : "upcoming";
          const locked = busy || !created || n > maxStep || current;
          return (
            <li
              key={n}
              className={styles.step}
              data-state={state}
              aria-current={current ? "step" : undefined}
            >
              <button
                type="button"
                className={styles.button}
                onClick={() => onGo(n)}
                disabled={locked}
                aria-label={stepAriaLabel(n, STEP_NAMES[n], state)}
              >
                <span className={styles.dot} aria-hidden="true">
                  {done ? (
                    <Check className={styles.check} strokeWidth={3} />
                  ) : (
                    n
                  )}
                </span>
                <span className={styles.text} aria-hidden="true">
                  <span className={styles.name}>{STEP_NAMES[n]}</span>
                  <span className={styles.meta}>
                    {n === 1 ? "Required" : isSkipped ? "Skipped" : "Optional"}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
