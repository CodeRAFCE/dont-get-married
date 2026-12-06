import { ArrowRight } from "lucide-react";
import { AccountAction } from "../components/account-action";
import { MOBILE_MENU_ID } from "../constants";
import { journeySteps } from "../journey";
import styles from "./mobile-menu.module.css";

type MobileMenuProps = {
  open: boolean;
  onNavigate: () => void;
};

/** Dropdown panel shown below the header on tablet and mobile widths. */
export function MobileMenu({ open, onNavigate }: MobileMenuProps) {
  return (
    <div
      id={MOBILE_MENU_ID}
      className={styles.menu}
      inert={!open}
      data-lenis-prevent
    >
      <ul>
        {journeySteps.map(({ id, title }) => (
          <li key={id}>
            <a href={`#${id}`} onClick={onNavigate}>
              {title}
              <ArrowRight
                size={17}
                className="text-primary"
                aria-hidden="true"
              />
            </a>
          </li>
        ))}
      </ul>
      <div className={styles.actions}>
        <AccountAction intent="login" />
        <AccountAction intent="signup" />
      </div>
    </div>
  );
}
