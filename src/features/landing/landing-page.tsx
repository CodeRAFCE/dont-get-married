import type { AccountState } from "./account-state";
import { MAIN_CONTENT_ID, PAGE_TOP_ID } from "./constants";
import { LandingFooter } from "./footer/landing-footer";
import { LandingHeader } from "./header/landing-header";
import { CelebrateSection } from "./sections/celebrate-section";
import { ClosingSection } from "./sections/closing-section";
import { HeroSection } from "./sections/hero-section";
import { InviteSection } from "./sections/invite-section";
import { JourneySection } from "./sections/journey-section";
import { PlanSection } from "./sections/plan-section";
import { SmoothScroll } from "./smooth-scroll";
import styles from "./landing.module.css";

/** Public marketing page. Composes the sections in reading order. */
export function LandingPage({ account }: { account: AccountState }) {
  return (
    <div id={PAGE_TOP_ID} className={styles.page}>
      <SmoothScroll />
      <a className={styles.skip} href={`#${MAIN_CONTENT_ID}`}>
        Skip to content
      </a>
      <LandingHeader account={account} />

      <main id={MAIN_CONTENT_ID} tabIndex={-1}>
        <HeroSection />
        <JourneySection />
        <PlanSection />
        <InviteSection />
        <CelebrateSection />
        <ClosingSection />
      </main>

      <LandingFooter />
    </div>
  );
}
