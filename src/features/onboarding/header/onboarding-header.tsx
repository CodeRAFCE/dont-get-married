"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ConnectedMark } from "@/components/brand/connected-mark";
import {
  SIGN_OUT_FAILED_MESSAGE,
  useSignOut,
} from "@/features/auth/hooks/use-sign-out";
import { ROUTES } from "@/lib/routes";
import { HEADER } from "../copy";
import styles from "./onboarding-header.module.css";

type OnboardingHeaderProps = {
  email: string;
  /** `finishLater` once the wedding exists and a wizard step is open. */
  action: "finishLater" | "signOut";
  /** Page name beside the logo. Join a wedding reuses this header. */
  label?: string;
};

/** Brand, the signed-in email, and Finish later or Sign out. */
export function OnboardingHeader({
  email,
  action,
  label = HEADER.label,
}: OnboardingHeaderProps) {
  const { pending, failed, signOut } = useSignOut();

  return (
    <header className={styles.header}>
      <Link
        className={styles.brand}
        href={ROUTES.home}
        aria-label="Make My Marriage — home"
      >
        <ConnectedMark className={styles.mark} />
        <span className={styles.label}>{label}</span>
      </Link>
      <div className={styles.right}>
        <span className={styles.email}>{email}</span>
        {action === "finishLater" ? (
          <Link className={styles.link} href={ROUTES.dashboard}>
            {HEADER.finishLater}
            <ArrowRight className={styles.icon} aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            className={styles.link}
            onClick={signOut}
            disabled={pending}
          >
            {pending ? HEADER.signingOut : HEADER.signOut}
          </button>
        )}
        <span className="sr-only" role="status" aria-live="polite">
          {failed && SIGN_OUT_FAILED_MESSAGE}
        </span>
      </div>
    </header>
  );
}
