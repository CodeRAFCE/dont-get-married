"use client";

import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  SIGN_OUT_FAILED_MESSAGE,
  useSignOut,
} from "@/features/auth/hooks/use-sign-out";
import { Avatar } from "../components/avatar";
import { ROLE_LABELS, SIDEBAR } from "../copy";
import type { WorkspaceMember } from "../types";
import styles from "./sidebar-account.module.css";

type SidebarAccountProps = { me: WorkspaceMember; collapsed: boolean };

/** Who is signed in, their role here, and a sign-out shortcut. */
export function SidebarAccount({ me, collapsed }: SidebarAccountProps) {
  const { pending, failed, signOut } = useSignOut();

  return (
    <div className={styles.account} data-collapsed={collapsed}>
      <Avatar fullName={me.fullName} role={me.role} />
      {!collapsed && (
        <>
          <div className={styles.text}>
            <p className={styles.name}>{me.fullName}</p>
            <p className={styles.role}>{ROLE_LABELS[me.role]}</p>
          </div>
          <Button
            variant="quiet"
            size="icon-sm"
            onClick={signOut}
            disabled={pending}
            aria-label={SIDEBAR.signOut}
            title={SIDEBAR.signOut}
          >
            <LogOut strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {failed && SIGN_OUT_FAILED_MESSAGE}
      </span>
    </div>
  );
}
