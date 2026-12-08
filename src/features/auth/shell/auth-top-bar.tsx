import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ConnectedMark } from "@/components/brand/connected-mark";
import { ROUTES } from "@/lib/routes";
import { HOME_LINK_LABEL } from "../copy";
import styles from "./auth-top-bar.module.css";

export type BackLink = { href: string; label: string };

/** Back link, plus a home logo on phones where the brand panel is hidden. */
export function AuthTopBar({ back }: { back: BackLink }) {
  return (
    <div className={styles.topBar}>
      <Link className={styles.back} href={back.href}>
        <ArrowLeft size={16} aria-hidden="true" />
        {back.label}
      </Link>
      <Link
        className={styles.miniLogo}
        href={ROUTES.home}
        aria-label={HOME_LINK_LABEL}
      >
        <ConnectedMark className={styles.miniMark} />
      </Link>
    </div>
  );
}
