import { LockKeyhole, Mail, MessageCircle } from "lucide-react";
import { type StoryFeature, StorySection } from "../components/story-section";
import { sectionIds } from "../journey";
import { GuestListPreview } from "../previews/guest-list-preview";

const features: StoryFeature[] = [
  { icon: LockKeyhole, label: "A personal invitation link for each guest" },
  { icon: Mail, label: "Send invitations by email" },
  { icon: MessageCircle, label: "Share invitations on WhatsApp" },
];

export function InviteSection() {
  return (
    <StorySection
      id={sectionIds.invite}
      reversed
      eyebrow="Invite"
      title={
        <>
          Invitations as <em>personal</em> as your guest list.
        </>
      }
      intro="Give each guest or household a private link to your wedding website. They see the ceremonies they’re invited to and can RSVP for each event when you enable it."
      features={features}
      preview={<GuestListPreview />}
    />
  );
}
