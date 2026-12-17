import { OnboardingHeader } from "@/features/onboarding/header/onboarding-header";
import { JoinWeddingFlow } from "./components/join-wedding-flow";
import { PAGE } from "./copy";
import styles from "./join-wedding.module.css";
import type { CurrentMembership, InvitationRef, JoinEntry } from "./types";

type JoinWeddingPageProps = {
  email: string;
  entry: JoinEntry;
  /** The wedding this account already belongs to, if any. */
  membership: CurrentMembership | null;
  /** Invitation named in the URL: an email token or an inbox id. */
  initialRef: InvitationRef | null;
  /** This page with its query, for returning after login. */
  returnPath: string;
};

/** `/join-wedding`: find, review and accept an organizer invitation. */
export function JoinWeddingPage({ email, ...flow }: JoinWeddingPageProps) {
  return (
    <div className={styles.page}>
      <OnboardingHeader email={email} action="signOut" label={PAGE.label} />
      <JoinWeddingFlow email={email} {...flow} />
    </div>
  );
}
