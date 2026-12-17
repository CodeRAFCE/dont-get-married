"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { DRAWER_MEDIA, MAIN_ID } from "./constants";
import { useMediaQuery } from "./hooks/use-media-query";
import { WorkspaceSidebar } from "./sidebar/workspace-sidebar";
import { WorkspaceTopbar } from "./topbar/workspace-topbar";
import type { WorkspaceMember, WorkspacePage, WorkspaceWedding } from "./types";
import styles from "./workspace-shell.module.css";

type WorkspaceShellProps = {
  /** The nav entry marked as the current page. */
  active: WorkspacePage;
  /** The top bar's page heading. */
  title: string;
  wedding: WorkspaceWedding;
  me: WorkspaceMember;
  children: ReactNode;
};

/**
 * The organizer workspace around a page: sidebar, top bar and content. Page
 * content passed as children stays server-rendered. Owns the layout state:
 * the collapsed sidebar (1024px and up) and the drawer (below 1024px).
 */
export function WorkspaceShell(props: WorkspaceShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isDrawer = useMediaQuery(DRAWER_MEDIA);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const drawerShown = isDrawer && drawerOpen;

  function closeDrawer() {
    returnFocus.current = true;
    setDrawerOpen(false);
  }

  useEffect(() => {
    if (!drawerShown) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      returnFocus.current = true;
      setDrawerOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerShown]);

  // The menu button sits in the inert area while the drawer is open, so it
  // can only take focus back once the drawer has closed and rendered.
  useEffect(() => {
    if (drawerShown || !returnFocus.current) return;
    returnFocus.current = false;
    menuToggle.current?.focus();
  }, [drawerShown]);

  return (
    <div className={styles.app}>
      {drawerShown && (
        <div
          className={styles.backdrop}
          aria-hidden="true"
          onClick={closeDrawer}
        />
      )}
      <WorkspaceSidebar
        active={props.active}
        wedding={props.wedding}
        me={props.me}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        drawer={isDrawer ? (drawerOpen ? "open" : "closed") : "none"}
        onCloseDrawer={closeDrawer}
      />
      {/* Inert behind the open drawer, so Tab stays inside the drawer. */}
      <div className={styles.main} inert={drawerShown}>
        <WorkspaceTopbar
          title={props.title}
          me={props.me}
          drawerOpen={drawerShown}
          onOpenDrawer={() => setDrawerOpen(true)}
          menuToggleRef={menuToggle}
        />
        <main className={styles.content} id={MAIN_ID}>
          {props.children}
        </main>
      </div>
    </div>
  );
}
