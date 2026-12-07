import { ConnectedMark } from "@/components/brand/connected-mark";
import { cn } from "@/lib/utils";
import { AccountAction } from "../components/account-action";
import shared from "../landing.module.css";
import styles from "./closing-section.module.css";

export function ClosingSection() {
  return (
    <section
      className={cn(styles.closing, shared.centered)}
      aria-labelledby="closing-title"
    >
      <ConnectedMark className={styles.mark} />
      <div className={shared.wrap}>
        <h2 id="closing-title" className={shared.sectionTitle}>
          Start your wedding <em>together.</em>
        </h2>
        <p className={shared.intro}>
          Create your workspace, bring in the family and plan your first
          ceremony, at your own pace.
        </p>
        <div className={shared.actions}>
          <AccountAction intent="signup" size="xl" withArrow />
          <AccountAction intent="login" size="xl" />
        </div>
      </div>
    </section>
  );
}
