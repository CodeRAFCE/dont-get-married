import { Check, Wallet } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { type SampleTask, sampleEvents } from "./sample-wedding";
import shared from "./preview.module.css";
import styles from "./planning-preview.module.css";

const plannedEvents = sampleEvents.slice(0, 4);

/** Ceremony list with one expanded checklist and a saved vendor. */
export function PlanningPreview() {
  return (
    <Card
      className={cn(shared.card, shared.settle)}
      role="img"
      aria-label="Planning preview showing ceremonies, event checklists and a saved décor vendor."
    >
      <div className={shared.panelHeading}>
        <strong>Ceremonies</strong>
        <span>5 events · 12–15 Feb</span>
      </div>
      <div className={styles.events}>
        {plannedEvents.map((event) => (
          <div className={styles.event} key={event.name}>
            <div className={styles.row}>
              <span className={styles.date}>{event.day}</span>
              <div>
                <b>{event.name}</b>
                <small>
                  {event.place} · {event.time}
                </small>
              </div>
              <span className={styles.progress}>{event.progress}</span>
            </div>
            {event.tasks && <TaskList tasks={event.tasks} />}
          </div>
        ))}
      </div>
      <div className={styles.vendor}>
        <Wallet size={18} className="text-primary" aria-hidden="true" />
        <div>
          <small>Vendor · Décor</small>
          <b>Rangrez Décor</b>
          <small>Mehendi &amp; Sangeet</small>
        </div>
        <div>
          <b>₹1,85,000</b>
          <small className="text-success">Confirmed</small>
        </div>
      </div>
    </Card>
  );
}

function TaskList({ tasks }: { tasks: readonly SampleTask[] }) {
  return (
    <ul className={styles.tasks}>
      {tasks.map(({ label, done }) => (
        <li key={label}>
          {done ? (
            <>
              <Check size={13} aria-hidden="true" />
              <s>{label}</s>
            </>
          ) : (
            <>
              <span aria-hidden="true" /> {label}
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
