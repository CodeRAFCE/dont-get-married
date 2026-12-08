import Link from "next/link";
import { Button } from "@/components/ui/button";
import shared from "../auth.module.css";
import { StatusPanel } from "../components/status-panel";
import { ONBOARDING_PATH } from "../constants";

/** "Email verified." Onboarding asks for a login first if there is none. */
export function EmailVerified({ maskedEmail }: { maskedEmail: string }) {
  return (
    <StatusPanel tone="success" title="Email verified.">
      <p className={shared.description}>
        Thanks, {maskedEmail ? <strong>{maskedEmail}</strong> : "your email"} is
        confirmed. Next, set up your wedding. It only takes a minute.
      </p>
      <div className={shared.actions}>
        <Button asChild size="lg" className="w-full">
          <Link href={ONBOARDING_PATH}>Set up your wedding</Link>
        </Button>
      </div>
    </StatusPanel>
  );
}
