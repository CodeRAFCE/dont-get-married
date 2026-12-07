import { ROUTES } from "@/lib/routes";
import type { GoogleResult } from "./copy";
import { RegisterForm } from "./forms/register-form";
import { AuthShell } from "./shell/auth-shell";

/** `/register`: create an organizer account. */
export function RegisterPage({
  googleResult,
}: {
  googleResult?: GoogleResult;
}) {
  return (
    <AuthShell
      screen="register"
      back={{ href: ROUTES.home, label: "Back to home" }}
    >
      <RegisterForm googleResult={googleResult} />
    </AuthShell>
  );
}
