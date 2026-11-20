"use client";

import { useEffect, useLayoutEffect } from "react";

/** Attribute toggled on the sticky header element by the scroll controller. */
export const headerScrolledAttribute = "data-scrolled";

// useLayoutEffect only runs in the browser; the server fallback avoids the
// React SSR warning while still letting hydration apply the state pre-paint.
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Drives the transparent-to-glass header without React state.
 *
 * The attribute is toggled directly on the server-rendered header so scrolling
 * never re-renders the navigation tree. Reading scrollY on mount also covers a
 * reload that restores a non-zero position, and `pageshow` covers bfcache
 * restores; both run before the first scroll event would arrive.
 */
export function HeaderScrollState() {
  useIsomorphicLayoutEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!header) return;

    const sync = () => {
      const scrolled = window.scrollY > 0;
      if (header.hasAttribute(headerScrolledAttribute) !== scrolled) {
        header.toggleAttribute(headerScrolledAttribute, scrolled);
      }
    };

    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);

  return null;
}
