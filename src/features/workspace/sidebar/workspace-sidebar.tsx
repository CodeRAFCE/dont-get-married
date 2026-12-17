"use client";

import { useEffect, useRef } from "react";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { ConnectedMark } from "@/components/brand/connected-mark";
import { Button } from "@/components/ui/button";
import { NAV_ID } from "../constants";
import { coupleName, SIDEBAR, weddingSubline } from "../copy";
import { navGroupsFor } from "../navigation";
import type {
  WorkspaceMember,
  WorkspacePage,
  WorkspaceWedding,
} from "../types";
import { SidebarAccount } from "./sidebar-account";
import { SidebarItem } from "./sidebar-item";
import styles from "./workspace-sidebar.module.css";

type WorkspaceSidebarProps = {
  active: WorkspacePage;
  wedding: WorkspaceWedding;
  me: WorkspaceMember;
  collapsed: boolean;
  onToggleCollapse: () => void;
  /** `none` at 1024px and up, where the sidebar is always shown. */
  drawer: "none" | "open" | "closed";
  onCloseDrawer: () => void;
};

/** The wedding's name and date, the nav, and the signed-in organizer. */
export function WorkspaceSidebar(props: WorkspaceSidebarProps) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const collapsed = props.collapsed && props.drawer === "none";

  useEffect(() => {
    if (props.drawer === "open") closeButton.current?.focus();
  }, [props.drawer]);

  return (
    <aside
      id={NAV_ID}
      className={styles.sidebar}
      data-collapsed={collapsed}
      data-open={props.drawer === "open"}
      inert={props.drawer === "closed"}
      aria-label={SIDEBAR.label}
    >
      <div className={styles.head}>
        <span className={styles.logo}>
          <ConnectedMark className={styles.mark} strokeWidth={3.4} />
        </span>
        {!collapsed && (
          <div className={styles.wedding}>
            <p className={styles.names}>{coupleName(props.wedding)}</p>
            <p className={styles.subline}>{weddingSubline(props.wedding)}</p>
          </div>
        )}
        <Button
          ref={closeButton}
          variant="quiet"
          size="icon-sm"
          className={styles.close}
          onClick={props.onCloseDrawer}
          aria-label={SIDEBAR.close}
        >
          <X strokeWidth={1.9} aria-hidden="true" />
        </Button>
      </div>
      <nav className={styles.nav} aria-label={SIDEBAR.nav}>
        {navGroupsFor(props.me.role).map((group) => (
          <div key={group.label} className={styles.group}>
            <p className={styles.groupLabel}>{group.label}</p>
            {group.items.map((item) => (
              <SidebarItem
                key={item.page}
                kind="link"
                href={item.href}
                icon={item.icon}
                label={item.label}
                current={item.page === props.active}
                collapsed={collapsed}
              />
            ))}
          </div>
        ))}
      </nav>
      <div className={styles.foot}>
        <div className={styles.collapse}>
          <SidebarItem
            kind="button"
            icon={collapsed ? PanelLeftOpen : PanelLeftClose}
            label={collapsed ? SIDEBAR.expandShort : SIDEBAR.collapse}
            ariaLabel={collapsed ? SIDEBAR.expand : SIDEBAR.collapse}
            ariaControls={NAV_ID}
            ariaExpanded={!collapsed}
            onClick={props.onToggleCollapse}
            collapsed={collapsed}
          />
        </div>
        <SidebarAccount me={props.me} collapsed={collapsed} />
      </div>
    </aside>
  );
}
