import { CircleAlert, LockKeyhole } from "lucide-react";
import { ConnectedMark } from "@/components/brand/connected-mark";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  attentionTasks,
  dashboardLinks,
  dashboardMetrics,
  sampleCouple,
  sampleEvents,
  sampleWedding,
} from "./sample-wedding";
import styles from "./dashboard-preview.module.css";

const upcomingEvents = sampleEvents.slice(0, 2);

/** Desktop browser mock of the organizer dashboard. */
export function DashboardPreview({ className }: { className?: string }) {
  return (
    <Card
      className={cn(styles.dashboard, className)}
      role="img"
      aria-label="Organizer dashboard preview for Ananya and Kabir, with five events, tasks, wedding expenses and guest records."
    >
      <div className={styles.chrome}>
        <span />
        <span />
        <span />
        <p>
          <LockKeyhole size={12} aria-hidden="true" />
          {` ${sampleCouple.names} · Wedding workspace`}
        </p>
      </div>

      <div className={styles.layout}>
        <div className={styles.sidebar}>
          <div className={styles.workspace}>
            <ConnectedMark className="size-8 rounded-md bg-section-blush p-1 text-primary" />
            <div>
              <strong>{sampleCouple.names}</strong>
              <span>
                {`${sampleWedding.shortDate} · ${sampleWedding.city}`}
              </span>
            </div>
          </div>
          <ul>
            {dashboardLinks.map(({ label, icon: Icon }) => (
              <li key={label}>
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.main}>
          <div className={styles.top}>
            <strong>Dashboard</strong>
            <span className={styles.avatar}>{sampleCouple.initials}</span>
          </div>
          <div className={styles.overview}>
            <p>Your wedding</p>
            <strong>{sampleCouple.names}</strong>
            <span>{`${sampleWedding.date} · ${sampleWedding.city}`}</span>
          </div>
          <dl className={styles.metrics}>
            {dashboardMetrics.map(({ label, value, total, note }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  {value}
                  {total && (
                    <>
                      {" "}
                      <small>{total}</small>
                    </>
                  )}
                </dd>
                <dd>{note}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.panels}>
            <div className={styles.panel}>
              <strong>Needs your attention</strong>
              <span className={styles.overdue}>
                <CircleAlert size={13} aria-hidden="true" /> 1 task is overdue
              </span>
              {attentionTasks.map((task, index) => (
                <p
                  key={task.label}
                  // Only the first task fits on smaller screens.
                  className={index > 0 ? styles.extraTask : undefined}
                >
                  <b>{task.label}</b>
                  <small>{task.event}</small>
                </p>
              ))}
            </div>
            <div className={styles.panel}>
              <strong>Coming up next</strong>
              {upcomingEvents.map((event) => (
                <p key={event.name}>
                  <b>{event.name}</b>
                  <small>
                    {event.day} · {event.time} · {event.place}
                  </small>
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
