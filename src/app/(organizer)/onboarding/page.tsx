import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePageSession } from "@/features/auth/services/require-page-session";
import { OnboardingPage } from "@/features/onboarding/onboarding-page";
import {
  detailsFromWedding,
  parseResumeStep,
} from "@/features/onboarding/resume";
import { getCurrentMembership } from "@/features/wedding/services/membership";
import { toWeddingDto } from "@/features/wedding/services/wedding-dto";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Set up your wedding · Make My Marriage",
  robots: { index: false },
};

export default async function Onboarding({
  searchParams,
}: PageProps<"/onboarding">) {
  const { user } = await requirePageSession(ROUTES.onboarding);
  const current = await getCurrentMembership(user._id);

  if (!current) {
    return <OnboardingPage fullName={user.fullName} email={user.email} />;
  }

  // The wedding exists. An admin can pick the optional steps back up with
  // `?step=`; everyone else has nothing to set up and belongs on the dashboard.
  const step = parseResumeStep((await searchParams).step);
  if (current.membership.role !== "admin" || !step) {
    redirect(ROUTES.dashboard);
  }
  return (
    <OnboardingPage
      fullName={user.fullName}
      email={user.email}
      resume={{
        step,
        details: detailsFromWedding(toWeddingDto(current.wedding)),
      }}
    />
  );
}
