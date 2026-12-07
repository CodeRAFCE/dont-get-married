import { ConnectedMark } from "@/components/brand/connected-mark";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  type SampleRsvp,
  sampleCouple,
  sampleInvitation,
  sampleWedding,
} from "./sample-wedding";
import shared from "./preview.module.css";
import styles from "./invitation-preview.module.css";

const rsvpBadges: Record<SampleRsvp, { label: string; className: string }> = {
  attending: {
    label: "Attending",
    className: "bg-success-background text-success",
  },
  pending: { label: "RSVP", className: "bg-section-blush text-primary" },
};

/** Phone mock of a guest's personal wedding website. */
export function InvitationPreview({ className }: { className?: string }) {
  const [firstPartner, secondPartner] = sampleCouple.partners;

  return (
    <Card
      className={cn(styles.phone, className)}
      role="img"
      aria-label="Personalized wedding website preview for the Mehta family, showing their three invited ceremonies and event-by-event RSVP."
    >
      <div className={styles.notch} />
      <p className={styles.label}>
        {`Invitation for the ${sampleInvitation.family}`}
      </p>
      <div className={styles.cover}>
        <ConnectedMark className="mx-auto size-9 text-primary" />
        <p>Together with their families</p>
        <strong>
          {`${firstPartner} `}
          <em>&amp;</em>
          {` ${secondPartner}`}
        </strong>
        <span>{`${sampleWedding.weekdayDate} · ${sampleWedding.city}`}</span>
      </div>
      <div className={styles.body}>
        <strong>{`Dear ${sampleInvitation.family},`}</strong>
        <p>We would love to celebrate with you.</p>
        <ul>
          {sampleInvitation.events.map(({ event, rsvp }) => {
            const badge = rsvpBadges[rsvp];
            return (
              <li key={event.name}>
                <div>
                  <b>{event.name}</b>
                  <span>
                    {event.day} · {event.time}
                  </span>
                </div>
                <small className={cn(shared.pill, badge.className)}>
                  {badge.label}
                </small>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
