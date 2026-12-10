import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import type { OrganizerRole } from "@/features/wedding/constants";
import { Button } from "@/components/ui/button";
import { StateIcon } from "../components/state-icon";
import { ViewHeading } from "../components/view-heading";
import { joinedText, SUCCESS } from "../copy";
import shared from "../join-wedding.module.css";

type SuccessViewProps = {
  coupleLabel: string;
  role: OrganizerRole;
  /** Where the accept API sends a new member, normally the dashboard. */
  nextPath: string;
};

/** Joined: welcome, and the way into the wedding's dashboard. */
export function SuccessView({ coupleLabel, role, nextPath }: SuccessViewProps) {
  return (
    <>
      <div role="status">
        <StateIcon icon={Check} tone="success" />
        <ViewHeading
          kicker={SUCCESS.kicker}
          title={SUCCESS.title}
          accent={SUCCESS.accent}
          lead={joinedText(coupleLabel, role)}
        />
      </div>
      <div className={shared.actions}>
        <Button asChild size="cta" className="flex-auto">
          <Link href={nextPath}>
            {SUCCESS.dashboard}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </>
  );
}
