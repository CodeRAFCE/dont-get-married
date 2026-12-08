"use client";

import Link from "next/link";
import { Calendar, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROUTES } from "@/lib/routes";
import { TOPBAR } from "../copy";
import menu from "./topbar-menu.module.css";
import styles from "./quick-actions-menu.module.css";

/**
 * "+ New": shortcuts to create things. V0.1 has events only; tasks,
 * expenses and guests join as their modules are released.
 */
export function QuickActionsMenu() {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          size="md"
          className={styles.trigger}
          aria-label={TOPBAR.quickActions}
        >
          <Plus strokeWidth={2} aria-hidden="true" />
          <span className={styles.label}>{TOPBAR.newLabel}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className={menu.panel}
        aria-label={TOPBAR.quickActions}
      >
        <DropdownMenuItem asChild>
          <Link href={ROUTES.addEvent}>
            <Calendar strokeWidth={1.75} aria-hidden="true" />
            {TOPBAR.addEvent}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
