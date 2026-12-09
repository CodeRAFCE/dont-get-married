import type { OnboardingResume } from "./types";
import { SetupWizard } from "./wizard/setup-wizard";

type OnboardingPageProps = {
  fullName: string;
  email: string;
  /** Present when the wedding already exists and the wizard resumes. */
  resume?: OnboardingResume;
};

/**
 * `/onboarding`: create a wedding in four steps (only the first is required),
 * or follow the Join hint to accept an invitation instead.
 */
export function OnboardingPage({
  fullName,
  email,
  resume,
}: OnboardingPageProps) {
  return <SetupWizard fullName={fullName} email={email} resume={resume} />;
}
