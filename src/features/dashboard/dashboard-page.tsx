import { WorkspaceShell } from "@/features/workspace/workspace-shell";
import { countdownFor } from "./countdown";
import { PAGE_TITLE } from "./copy";
import styles from "./dashboard.module.css";
import { SetupCard } from "./sections/setup-card";
import { UpcomingEventsPanel } from "./sections/upcoming-events-panel";
import { WeddingHeader } from "./sections/wedding-header";
import type { DashboardView } from "./types";

type DashboardPageProps = { view: DashboardView; now?: Date };

/** The organizer dashboard as released in V0.1, inside the workspace shell. */
export function DashboardPage({ view, now }: DashboardPageProps) {
  const countdown = countdownFor(
    view.wedding.weddingDate,
    view.wedding.timezone,
    now,
  );

  return (
    <WorkspaceShell
      active="dashboard"
      title={PAGE_TITLE}
      wedding={view.wedding}
      me={view.me}
    >
      <div className={styles.dashboard}>
        <WeddingHeader
          wedding={view.wedding}
          countdown={countdown}
          activeEventCount={view.activeEventCount}
        />
        {view.activeEventCount === 0 && <SetupCard />}
        <UpcomingEventsPanel />
      </div>
    </WorkspaceShell>
  );
}
