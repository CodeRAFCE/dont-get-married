"use client";

import { useEffect, useReducer } from "react";
import { STEP_PARAM, type StepNumber } from "../constants";

export type WizardStep = StepNumber | "done";

type WizardState = {
  step: WizardStep;
  /** Furthest step reached; earlier steps can be revisited. */
  maxStep: StepNumber;
  created: boolean;
  skipped: StepNumber[];
};

type WizardAction =
  | { type: "created" }
  | { type: "goTo"; step: StepNumber }
  | { type: "next" }
  | { type: "skip" }
  | { type: "back" }
  | { type: "finish"; anySent: boolean };

function nextStep(step: StepNumber): StepNumber {
  return Math.min(step + 1, 4) as StepNumber;
}

function without(skipped: StepNumber[], step: StepNumber) {
  return skipped.filter((item) => item !== step);
}

function reducer(state: WizardState, action: WizardAction): WizardState {
  const { step } = state;
  switch (action.type) {
    case "created": {
      const target = step === 1 ? 2 : step;
      return {
        ...state,
        created: true,
        step: target,
        maxStep: Math.max(state.maxStep, 2) as StepNumber,
      };
    }
    case "goTo":
      return { ...state, step: action.step };
    case "next": {
      if (step === "done") return state;
      const target = nextStep(step);
      return {
        ...state,
        step: target,
        maxStep: Math.max(state.maxStep, target) as StepNumber,
        skipped: without(state.skipped, step),
      };
    }
    case "skip": {
      if (step === "done") return state;
      const skipped = [...without(state.skipped, step), step];
      if (step === 4) return { ...state, step: "done", skipped };
      const target = nextStep(step);
      return {
        ...state,
        step: target,
        maxStep: Math.max(state.maxStep, target) as StepNumber,
        skipped,
      };
    }
    case "back":
      return typeof step === "number" && step > 1
        ? { ...state, step: (step - 1) as StepNumber }
        : state;
    case "finish": {
      const rest = without(state.skipped, 4);
      return {
        ...state,
        step: "done",
        skipped: action.anySent ? rest : [...rest, 4],
      };
    }
  }
}

/**
 * The wizard's position. Step 1 creates the wedding once; later steps are
 * optional and can be skipped. Once the wedding exists the step is mirrored in
 * `?step=`, and the onboarding page reads it back after a reload: it starts
 * the wizard at `resumeStep` with the wedding already created. The completion
 * card is not mirrored, so reloading it resumes at step 4.
 */
export function useSetupWizard(resumeStep?: StepNumber) {
  const [state, dispatch] = useReducer(
    reducer,
    resumeStep
      ? { step: resumeStep, maxStep: resumeStep, created: true, skipped: [] }
      : { step: 1, maxStep: 1, created: false, skipped: [] },
  );

  useEffect(() => {
    if (!state.created || state.step === "done") return;
    const url = new URL(window.location.href);
    url.searchParams.set(STEP_PARAM, String(state.step));
    window.history.replaceState(window.history.state, "", url);
  }, [state.created, state.step]);

  return {
    ...state,
    markCreated: () => dispatch({ type: "created" }),
    goTo: (step: StepNumber) => dispatch({ type: "goTo", step }),
    next: () => dispatch({ type: "next" }),
    skip: () => dispatch({ type: "skip" }),
    back: () => dispatch({ type: "back" }),
    finish: (anySent: boolean) => dispatch({ type: "finish", anySent }),
  };
}

export type SetupWizard = ReturnType<typeof useSetupWizard>;
