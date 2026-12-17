import Link from "next/link";
import {
  Ban,
  Check,
  Clock,
  Link2Off,
  MailWarning,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { BusyButton } from "../components/busy-button";
import { SideNote } from "../components/side-note";
import { StateIcon } from "../components/state-icon";
import { SwitchAccountButton } from "../components/switch-account-button";
import { ViewHeading } from "../components/view-heading";
import { signedInAs, UNAVAILABLE, UNAVAILABLE_ACTIONS, WAITING } from "../copy";
import shared from "../join-wedding.module.css";
import type { Unavailable, UnavailableReason } from "../types";

const ICONS: Record<
  UnavailableReason,
  { icon: LucideIcon; tone: "success" | "warning" | "error" }
> = {
  alreadyJoined: { icon: Check, tone: "success" },
  expired: { icon: Clock, tone: "warning" },
  revoked: { icon: Ban, tone: "error" },
  wrongEmail: { icon: MailWarning, tone: "warning" },
  invalid: { icon: Link2Off, tone: "warning" },
};

type UnavailableViewProps = {
  unavailable: Unavailable;
  email: string;
  /** Just left another wedding: say so, and offer to wait instead. */
  departed: boolean;
  checking: boolean;
  onCheck: () => void;
  back: { label: string; href: string };
  /** This page, for returning after logging in with another email. */
  returnPath: string;
  onToast: (text: string) => void;
};

/** An invitation that can't be accepted: why, and what to do instead. */
export function UnavailableView({
  unavailable,
  email,
  departed,
  checking,
  onCheck,
  back,
  returnPath,
  onToast,
}: UnavailableViewProps) {
  const copy = UNAVAILABLE[unavailable.reason];
  const { icon, tone } = ICONS[unavailable.reason];

  return (
    <>
      <StateIcon icon={icon} tone={tone} />
      <ViewHeading
        title={copy.title}
        lead={copy.body({ email, ...unavailable })}
      />
      {departed && <SideNote>{UNAVAILABLE_ACTIONS.departedNote}</SideNote>}

      <div className={cn(shared.actions, shared.stack)}>
        {copy.action === "dashboard" && (
          <Button asChild size="cta">
            <Link href={ROUTES.dashboard}>{UNAVAILABLE_ACTIONS.dashboard}</Link>
          </Button>
        )}
        {copy.action === "login" && (
          <SwitchAccountButton returnPath={returnPath} onToast={onToast} />
        )}
        {copy.action === "check" && (
          <BusyButton
            pending={checking}
            pendingLabel={WAITING.checking}
            onClick={onCheck}
          >
            {departed
              ? UNAVAILABLE_ACTIONS.checkDeparted
              : UNAVAILABLE_ACTIONS.check}
          </BusyButton>
        )}
        <Button asChild variant="ghost" size="cta">
          <Link href={back.href}>{back.label}</Link>
        </Button>
      </div>
      <p className={shared.footNote}>{signedInAs(email)}</p>
    </>
  );
}
