"use client";

import { useEffect, useLayoutEffect } from "react";

/** Attribute toggled on the fixed header when the page is scrolled past the
 * activation threshold. At the top the header stays visible and boxless. */
export const headerScrolledAttribute = "data-scrolled";

/** Enter/exit thresholds in CSS pixels. The gap is deliberate hysteresis: a
 * trackpad or mobile viewport can oscillate by a few pixels at a boundary, and
 * a single threshold would flicker the glass surface in and out. */
export const headerScrollEnter = 24;
export const headerScrollExit = 16;

// useLayoutEffect only runs in the browser; the server fallback avoids the
// React SSR warning while still letting hydration apply the state pre-paint.
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Drives the transparent-to-glass header without React state.
 *
 * The attribute is toggled directly on the server-rendered header so scrolling
 * never re-renders the navigation tree. Reading scrollY on mount covers a
 * reload that restores a non-zero position and `pageshow` bfcache restores
 * before the first scroll event would arrive. The header itself is always
 * visible; only the Liquid Glass surface changes.
 */
export function HeaderScrollState() {
  useIsomorphicLayoutEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!header) return;

    const sync = () => {
      const scrollY = window.scrollY || 0;
      const scrolled = header.hasAttribute(headerScrolledAttribute)
        ? scrollY > headerScrollExit
        : scrollY >= headerScrollEnter;

      if (header.hasAttribute(headerScrolledAttribute) !== scrolled) {
        header.toggleAttribute(headerScrolledAttribute, scrolled);
      }
    };

    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync, { passive: true });
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);

  return null;
}
