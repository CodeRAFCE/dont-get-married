import Link from "next/link";
import { Calendar, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/lib/routes";
import { EmptyState } from "../components/empty-state";
import { PanelHeader } from "../components/panel-header";
import { UPCOMING } from "../copy";
import shared from "../dashboard.module.css";
import styles from "./upcoming-events-panel.module.css";

/**
 * "Coming up next". A new wedding has no events, so this shows the empty
 * state; the event timeline is added with EVT.
 */
export function UpcomingEventsPanel() {
  return (
    <section
      className={cn(shared.card, styles.panel)}
      aria-labelledby="upcoming-title"
    >
      <PanelHeader id="upcoming-title" title={UPCOMING.title}>
        <Link className={styles.link} href={ROUTES.events}>
          {UPCOMING.viewAll}
        </Link>
        <Button asChild variant="quiet" size="icon-sm">
          <Link
            href={ROUTES.addEvent}
            aria-label={UPCOMING.add}
            title={UPCOMING.add}
          >
            <Plus strokeWidth={2} aria-hidden="true" />
          </Link>
        </Button>
      </PanelHeader>
      <EmptyState
        icon={Calendar}
        title={UPCOMING.emptyTitle}
        body={UPCOMING.emptyBody}
        action={
          <Button asChild variant="outline" size="sm" className={styles.action}>
            <Link href={ROUTES.addEvent}>{UPCOMING.emptyAction}</Link>
          </Button>
        }
      />
    </section>
  );
}
