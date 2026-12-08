import { ROUTES } from "@/lib/routes";
import type { LoginNotice } from "./constants";
import type { GoogleResult } from "./copy";
import { LoginForm } from "./forms/login-form";
import { AuthShell } from "./shell/auth-shell";

/** `/login`: email or Google sign-in for organizers. */
type LoginPageProps = {
  googleResult?: GoogleResult;
  notice?: LoginNotice;
  returnPath?: string | null;
};

export function LoginPage({
  googleResult,
  notice,
  returnPath,
}: LoginPageProps) {
  return (
    <AuthShell
      screen="login"
      back={{ href: ROUTES.home, label: "Back to home" }}
    >
      <LoginForm
        googleResult={googleResult}
        notice={notice}
        returnPath={returnPath}
      />
    </AuthShell>
  );
}
