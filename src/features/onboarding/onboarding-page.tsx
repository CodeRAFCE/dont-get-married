import Link from "next/link";
import { ConnectedMark } from "@/components/brand/connected-mark";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { ROUTES } from "@/lib/routes";

type OnboardingPageProps = { fullName: string; email: string };

/**
 * `/onboarding`: temporary placeholder so the sign-up → login → sign-out loop
 * can be tested. The real wedding setup flow (WED, V0.1) replaces it.
 */
export function OnboardingPage({ fullName, email }: OnboardingPageProps) {
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-6">
      <div className="w-full max-w-md text-center">
        <Link
          href={ROUTES.home}
          aria-label="Make My Marriage — home"
          className="mx-auto block w-fit rounded-md"
        >
          <ConnectedMark className="size-14 text-primary" />
        </Link>
        <h1 className="mt-6 text-3xl font-semibold text-foreground">
          Welcome, {fullName}.
        </h1>
        <p className="mt-3 text-muted-foreground">
          You&apos;re signed in as {email}. Wedding setup is coming soon.
        </p>
        <SignOutButton className="mt-8" />
      </div>
    </main>
  );
}
