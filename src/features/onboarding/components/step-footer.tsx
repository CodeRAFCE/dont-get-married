import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FOOTER } from "../copy";
import styles from "./step-footer.module.css";

type StepFooterProps = {
  /** Omit on step 1, which has no Back. */
  onBack?: () => void;
  /** Right-hand actions, primary last. */
  children: ReactNode;
};

/** Divider row under a step: Back on the left, actions on the right. */
export function StepFooter({ onBack, children }: StepFooterProps) {
  return (
    <div className={styles.footer}>
      {onBack ? (
        <Button
          variant="ghost"
          size="cta"
          className={styles.back}
          onClick={onBack}
        >
          <ArrowLeft aria-hidden="true" />
          {FOOTER.back}
        </Button>
      ) : (
        <span />
      )}
      <div className={styles.actions}>{children}</div>
    </div>
  );
}
