import { LockKeyhole, Mail, MessageCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { sampleGuests, sampleInvitation } from "./sample-wedding";
import shared from "./preview.module.css";
import styles from "./guest-list-preview.module.css";

/** Guest table with per-event RSVPs and a personal invitation link. */
export function GuestListPreview() {
  return (
    <Card
      className={cn(shared.card, shared.settle)}
      role="img"
      aria-label="Guest management preview showing ceremony assignments, RSVP responses by event, and how to share a personal invitation link."
    >
      <div className={shared.panelHeading}>
        <strong>Guests</strong>
        <span>186 guest records</span>
      </div>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Family</th>
            <th scope="col">Invited to</th>
            <th scope="col">RSVP</th>
          </tr>
        </thead>
        <tbody>
          {sampleGuests.map((guest) => (
            <tr key={guest.family}>
              <th scope="row">
                {guest.family}
                <small>{guest.size}</small>
              </th>
              <td>{guest.invitedTo}</td>
              <td>
                <span className={cn(shared.pill, styles.status)}>
                  {guest.rsvp}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className={styles.share}>
        <LockKeyhole size={19} className="text-primary" aria-hidden="true" />
        <div>
          <strong>{`Share the ${sampleInvitation.family}’s invitation`}</strong>
          <p>Opens their private wedding website</p>
          <code>Personal link · ••••••••</code>
        </div>
        <div className={styles.channels}>
          <span>
            <MessageCircle size={14} aria-hidden="true" /> WhatsApp
          </span>
          <span>
            <Mail size={14} aria-hidden="true" /> Email
          </span>
        </div>
      </div>
    </Card>
  );
}
