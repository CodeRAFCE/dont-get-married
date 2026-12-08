import { SetupWizard } from "./wizard/setup-wizard";

type OnboardingPageProps = { fullName: string; email: string };

/**
 * `/onboarding`: create a wedding in four steps (only the first is required),
 * or follow the Join hint to accept an invitation instead.
 */
export function OnboardingPage({ fullName, email }: OnboardingPageProps) {
  return <SetupWizard fullName={fullName} email={email} />;
}
