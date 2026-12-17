"use client";

import Link from "next/link";
import { LogOut, User } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SIGN_OUT_FAILED_MESSAGE,
  useSignOut,
} from "@/features/auth/hooks/use-sign-out";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/lib/routes";
import { Avatar } from "../components/avatar";
import { ROLE_LABELS, TOPBAR } from "../copy";
import type { WorkspaceMember } from "../types";
import menu from "./topbar-menu.module.css";
import styles from "./profile-menu.module.css";

/** The avatar button: who is signed in, Account settings and Sign out. */
export function ProfileMenu({ me }: { me: WorkspaceMember }) {
  const { pending, failed, signOut } = useSignOut();

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          className={styles.trigger}
          aria-label={TOPBAR.accountMenu}
        >
          <Avatar fullName={me.fullName} role={me.role} size="md" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className={cn("w-65", menu.panel)}
          aria-label={TOPBAR.account}
        >
          <div className={styles.who}>
            <Avatar fullName={me.fullName} role={me.role} />
            <div className={styles.whoText}>
              <p className={styles.name}>{me.fullName}</p>
              <p className={styles.email}>{me.email}</p>
              <span className={styles.role}>{ROLE_LABELS[me.role]}</span>
            </div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href={ROUTES.accountSettings}>
              <User strokeWidth={1.75} aria-hidden="true" />
              {TOPBAR.accountSettings}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={pending} onSelect={signOut}>
            <LogOut strokeWidth={1.75} aria-hidden="true" />
            {pending ? TOPBAR.signingOut : TOPBAR.signOut}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="sr-only" role="status" aria-live="polite">
        {failed && SIGN_OUT_FAILED_MESSAGE}
      </span>
    </>
  );
}
