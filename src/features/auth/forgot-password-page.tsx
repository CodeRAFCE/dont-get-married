import { ROUTES } from "@/lib/routes";
import { ForgotPasswordForm } from "./forms/forgot-password-form";
import { AuthShell } from "./shell/auth-shell";

/** `/forgot-password`: request a reset link by email. */
export function ForgotPasswordPage() {
  return (
    <AuthShell
      screen="forgotPassword"
      back={{ href: ROUTES.login, label: "Back to log in" }}
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
