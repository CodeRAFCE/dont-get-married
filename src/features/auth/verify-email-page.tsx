import { ROUTES } from "@/lib/routes";
import { VerifyEmailLink } from "./forms/verify-email-link";
import { VerifyEmailWaiting } from "./forms/verify-email-waiting";
import { AuthShell } from "./shell/auth-shell";

/**
 * `/verify-email`: opens an emailed link (`?token=…`), or waits for the
 * account that just signed up to confirm its email.
 */
export function VerifyEmailPage({ token }: { token: string | null }) {
  return (
    <AuthShell
      screen="verifyEmail"
      back={{ href: ROUTES.login, label: "Back to log in" }}
    >
      {token ? <VerifyEmailLink token={token} /> : <VerifyEmailWaiting />}
    </AuthShell>
  );
}
