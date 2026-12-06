import { ConnectedMark } from "@/components/brand/connected-mark";
import { AccountAction } from "../components/account-action";
import { BACK_TO_TOP_LABEL, PAGE_TOP_ID } from "../constants";
import { journeySteps } from "../journey";
import shared from "../landing.module.css";
import styles from "./landing-footer.module.css";

export function LandingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={shared.wrap}>
        <div className={styles.grid}>
          <div>
            <a
              href={`#${PAGE_TOP_ID}`}
              className={styles.brand}
              aria-label={BACK_TO_TOP_LABEL}
            >
              <ConnectedMark className="size-11 text-primary" />
              <span>make my marriage</span>
            </a>
            <p className={styles.tagline}>
              One shared space to plan, invite, celebrate and remember an Indian
              wedding.
            </p>
          </div>
          <nav aria-label="Explore the page">
            <p className={styles.label}>Explore</p>
            <ul>
              {journeySteps.map(({ id, title }) => (
                <li key={id}>
                  <a href={`#${id}`}>{title}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className={styles.label}>Account</p>
            <ul>
              <li>
                <AccountAction
                  intent="signup"
                  variant="link"
                  className="px-0"
                />
              </li>
              <li>
                <AccountAction intent="login" variant="link" className="px-0" />
              </li>
            </ul>
          </div>
        </div>
        <p className={styles.copyright}>© Make My Marriage</p>
      </div>
    </footer>
  );
}
