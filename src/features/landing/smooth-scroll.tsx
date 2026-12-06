"use client";

import { useEffect } from "react";
import type Lenis from "lenis";
import "lenis/dist/lenis.css";

/** Smooths wheel scrolling on fine pointers unless the user prefers reduced motion. */
export function SmoothScroll() {
  useEffect(() => {
    const enabled = window.matchMedia(
      "(prefers-reduced-motion: no-preference) and (any-pointer: fine)",
    );
    let active = true;
    let scroll: Lenis | undefined;

    async function sync() {
      if (!enabled.matches) {
        scroll?.destroy();
        scroll = undefined;
        return;
      }

      const { default: Lenis } = await import("lenis");
      if (active && enabled.matches && !scroll) {
        scroll = new Lenis({ autoRaf: true, lerp: 0.12, syncTouch: false });
      }
    }

    void sync();
    enabled.addEventListener("change", sync);
    return () => {
      active = false;
      enabled.removeEventListener("change", sync);
      scroll?.destroy();
    };
  }, []);

  return null;
}
