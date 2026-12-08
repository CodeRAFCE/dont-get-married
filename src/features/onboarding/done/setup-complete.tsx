import Link from "next/link";
import { ArrowRight, Check, CircleMinus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/lib/routes";
import { WeddingCover } from "../components/wedding-cover";
import { COMPLETE, familyInvitedText } from "../copy";
import shared from "../onboarding.module.css";
import { weddingSummary } from "../preview/wedding-summary";
import type { WeddingDetails } from "../types";
import styles from "./setup-complete.module.css";

type SetupCompleteProps = {
  details: WeddingDetails;
  today: string;
  coverUrl?: string;
  partnerInvited: boolean;
  familyInvited: number;
};

/** "Your wedding space is ready": what was set up, then the dashboard. */
export function SetupComplete(props: SetupCompleteProps) {
  const summary = weddingSummary(props.details, props.today);
  const items = [
    { ok: true, text: COMPLETE.admin },
    {
      ok: Boolean(props.coverUrl),
      text: props.coverUrl ? COMPLETE.coverAdded : COMPLETE.coverNone,
    },
    {
      ok: props.partnerInvited,
      text: props.partnerInvited
        ? COMPLETE.partnerInvited
        : COMPLETE.partnerNone,
    },
    {
      ok: props.familyInvited > 0,
      text: props.familyInvited
        ? familyInvitedText(props.familyInvited)
        : COMPLETE.familyNone,
    },
  ];

  return (
    <main className={styles.center}>
      <div className={styles.card} role="status" aria-live="polite">
        <WeddingCover imageUrl={props.coverUrl} className={styles.cover} />
        <div className={styles.body}>
          <p className={shared.kicker}>{COMPLETE.kicker}</p>
          <h1 className={cn(shared.heading, styles.names)}>
            {summary.partnerOne} <em>&amp;</em> {summary.partnerTwo}
          </h1>
          <p className={cn(shared.lead, styles.line)}>{summary.line}</p>
          <ul className={styles.summary}>
            {items.map((item) => (
              <li key={item.text}>
                {item.ok ? (
                  <Check
                    className={styles.ok}
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                ) : (
                  <CircleMinus className={styles.skip} aria-hidden="true" />
                )}
                {item.text}
              </li>
            ))}
          </ul>
          <Button asChild size="cta" className="w-full">
            <Link href={ROUTES.dashboard}>
              {COMPLETE.goToDashboard}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <p className={styles.later}>{COMPLETE.later}</p>
        </div>
      </div>
    </main>
  );
}
