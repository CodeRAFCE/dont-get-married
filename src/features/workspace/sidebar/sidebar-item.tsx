import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import styles from "./sidebar-item.module.css";

type SidebarItemProps = {
  icon: LucideIcon;
  label: string;
  /** Icons only: the label becomes the tooltip and accessible name. */
  collapsed: boolean;
} & (
  | { kind: "link"; href: string; current: boolean }
  | {
      kind: "button";
      onClick: () => void;
      ariaLabel: string;
      ariaControls: string;
      ariaExpanded: boolean;
    }
);

/** One sidebar row: a nav link, or a control styled like one. */
export function SidebarItem(props: SidebarItemProps) {
  const Icon = props.icon;
  const content = (
    <>
      <Icon className={styles.icon} strokeWidth={1.75} aria-hidden="true" />
      <span className={styles.label}>{props.label}</span>
    </>
  );

  if (props.kind === "link") {
    return (
      <Link
        className={styles.item}
        data-collapsed={props.collapsed}
        href={props.href}
        aria-current={props.current ? "page" : undefined}
        aria-label={props.collapsed ? props.label : undefined}
        title={props.label}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={styles.item}
      data-collapsed={props.collapsed}
      onClick={props.onClick}
      aria-label={props.ariaLabel}
      aria-controls={props.ariaControls}
      aria-expanded={props.ariaExpanded}
      title={props.ariaLabel}
    >
      {content}
    </button>
  );
}
