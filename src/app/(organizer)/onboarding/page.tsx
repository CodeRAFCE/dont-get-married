import type { Metadata } from "next";
import { requirePageSession } from "@/features/auth/services/require-page-session";
import { OnboardingPage } from "@/features/onboarding/onboarding-page";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Set up your wedding · Make My Marriage",
  robots: { index: false },
};

export default async function Onboarding() {
  const { user } = await requirePageSession(ROUTES.onboarding);
  return <OnboardingPage fullName={user.fullName} email={user.email} />;
}
