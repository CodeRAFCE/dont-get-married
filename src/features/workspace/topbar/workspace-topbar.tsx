import type { RefObject } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NAV_ID } from "../constants";
import { TOPBAR } from "../copy";
import type { WorkspaceMember } from "../types";
import { ProfileMenu } from "./profile-menu";
import { QuickActionsMenu } from "./quick-actions-menu";
import styles from "./workspace-topbar.module.css";

type WorkspaceTopbarProps = {
  title: string;
  me: WorkspaceMember;
  drawerOpen: boolean;
  onOpenDrawer: () => void;
  menuToggleRef: RefObject<HTMLButtonElement | null>;
};

/** Sticky bar: the drawer toggle, the page title, New and the account menu. */
export function WorkspaceTopbar({
  title,
  me,
  drawerOpen,
  onOpenDrawer,
  menuToggleRef,
}: WorkspaceTopbarProps) {
  return (
    <header className={styles.topbar}>
      <Button
        ref={menuToggleRef}
        variant="quiet"
        size="icon-md"
        className={styles.menuToggle}
        onClick={onOpenDrawer}
        aria-label={TOPBAR.openNav}
        aria-controls={NAV_ID}
        aria-expanded={drawerOpen}
      >
        <Menu strokeWidth={1.75} aria-hidden="true" />
      </Button>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.actions}>
        <QuickActionsMenu />
        <ProfileMenu me={me} />
      </div>
    </header>
  );
}
