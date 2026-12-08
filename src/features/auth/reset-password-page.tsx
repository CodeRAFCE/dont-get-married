import { ROUTES } from "@/lib/routes";
import { ResetPasswordForm } from "./forms/reset-password-form";
import { AuthShell } from "./shell/auth-shell";

/** `/reset-password?token=…`: choose a new password from an emailed link. */
export function ResetPasswordPage({ token }: { token: string | null }) {
  return (
    <AuthShell
      screen="resetPassword"
      back={{ href: ROUTES.login, label: "Back to log in" }}
    >
      <ResetPasswordForm token={token} />
    </AuthShell>
  );
}
