"use client";

import { useEffect, useRef, useState } from "react";
import { ConnectedMark } from "@/components/brand/connected-mark";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AccountAction } from "../components/account-action";
import {
  BACK_TO_TOP_LABEL,
  DESKTOP_NAV_QUERY,
  MOBILE_MENU_ID,
  PAGE_TOP_ID,
} from "../constants";
import { journeySteps } from "../journey";
import shared from "../landing.module.css";
import { MobileMenu } from "./mobile-menu";
import styles from "./landing-header.module.css";

export function LandingHeader() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  const close = () => setOpen(false);

  // Close the menu on a tap or click outside the navigation.
  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !nav.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  // Close the menu when the viewport grows into the desktop layout.
  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP_NAV_QUERY);
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <header className={styles.header}>
      <nav
        ref={nav}
        className={styles.navigation}
        aria-label="Main navigation"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) close();
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            close();
            toggle.current?.focus();
          }
        }}
      >
        <a
          className={styles.brand}
          href={`#${PAGE_TOP_ID}`}
          aria-label={BACK_TO_TOP_LABEL}
          onClick={close}
        >
          <ConnectedMark className="size-8.5 shrink-0 text-primary" />
        </a>

        <ul className={styles.desktopLinks}>
          {journeySteps.map(({ id, title }) => (
            <li key={id}>
              <a href={`#${id}`}>{title}</a>
            </li>
          ))}
        </ul>

        <div className={styles.headerActions}>
          <AccountAction
            intent="login"
            variant="ghost"
            className={styles.desktopLogin}
          />
          <AccountAction
            intent="signup"
            className={cn(shared.lift, styles.headerStart)}
          />
          <Button
            ref={toggle}
            variant="outline"
            size="icon"
            className={cn(styles.menuToggle, "rounded-xl")}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls={MOBILE_MENU_ID}
            onClick={() => setOpen((isOpen) => !isOpen)}
          >
            <span className={styles.menuIcon} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </Button>
        </div>

        <MobileMenu open={open} onNavigate={close} />
      </nav>
    </header>
  );
}
