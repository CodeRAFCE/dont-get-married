import type { ReactNode } from "react";
import { ConnectedMark } from "@/components/brand/connected-mark";
import type { AuthScreen } from "../copy";
import { AuthTopBar, type BackLink } from "./auth-top-bar";
import { BrandPanel } from "./brand-panel";
import styles from "./auth-shell.module.css";

type AuthShellProps = {
  screen: AuthScreen;
  back: BackLink;
  children: ReactNode;
};

/** Shared frame for every account screen: brand panel, top bar and form panel. */
export function AuthShell({ screen, back, children }: AuthShellProps) {
  return (
    <div className={styles.auth}>
      <BrandPanel screen={screen} />
      <main className={styles.formSide}>
        <ConnectedMark className={styles.backgroundArt} strokeWidth={0.3} />
        <AuthTopBar back={back} />
        <div className={styles.formWrap}>
          <div className={styles.panel}>
            <ConnectedMark className={styles.cardLogo} />
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
