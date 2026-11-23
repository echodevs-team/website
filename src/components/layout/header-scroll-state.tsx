"use client";

import { useEffect, useLayoutEffect } from "react";

/** Attribute toggled on the fixed header when the page is scrolled past the
 * activation threshold. */
export const headerScrolledAttribute = "data-scrolled";
/** Attribute used on short, non-scrollable pages where hiding the header would
 * leave pointer users without a way to recover the navigation. */
export const headerNavVisibleAttribute = "data-nav-visible";

/** Enter/exit thresholds in CSS pixels. The gap is deliberate hysteresis: a
 * trackpad or mobile viewport can oscillate by a few pixels at a boundary, and
 * a single threshold would flicker the whole header in and out. */
export const headerScrollEnter = 24;
export const headerScrollExit = 16;

// useLayoutEffect only runs in the browser; the server fallback avoids the
// React SSR warning while still letting hydration apply the state pre-paint.
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function hasRecoverableScroll(): boolean {
  const root = document.documentElement;
  const content = Math.max(root.scrollHeight, document.body?.scrollHeight ?? 0);
  const maxScroll = Math.max(0, content - window.innerHeight);
  // If the page cannot be scrolled far enough to cross the activation
  // threshold, the header has no scroll gesture that can reveal it. Keeping it
  // visible is the safest recovery path for pointer users.
  return maxScroll >= headerScrollEnter;
}

/**
 * Drives the hidden-to-glass header without React state.
 *
 * The attributes are toggled directly on the server-rendered header so
 * scrolling never re-renders the navigation tree. Reading scrollY and the
 * document height on mount covers a reload that restores a non-zero position,
 * short pages, and `pageshow` bfcache restores before the first scroll event
 * would arrive.
 */
export function HeaderScrollState() {
  useIsomorphicLayoutEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!header) return;

    // Document height is measured only when it can change; reading it in the
    // scroll handler would force layout work on every scroll frame.
    let recoverable = hasRecoverableScroll();

    const sync = (measure = false) => {
      if (measure) recoverable = hasRecoverableScroll();
      const scrollY = window.scrollY || 0;
      const scrolled = header.hasAttribute(headerScrolledAttribute)
        ? scrollY > headerScrollExit
        : scrollY >= headerScrollEnter;
      const navVisible = !scrolled && !recoverable;

      if (header.hasAttribute(headerScrolledAttribute) !== scrolled) {
        header.toggleAttribute(headerScrolledAttribute, scrolled);
      }
      if (header.hasAttribute(headerNavVisibleAttribute) !== navVisible) {
        header.toggleAttribute(headerNavVisibleAttribute, navVisible);
      }
    };
    const syncScroll = () => sync();
    const syncLayout = () => sync(true);

    sync(true);
    window.addEventListener("scroll", syncScroll, { passive: true });
    window.addEventListener("resize", syncLayout, { passive: true });
    window.addEventListener("pageshow", syncLayout);
    return () => {
      window.removeEventListener("scroll", syncScroll);
      window.removeEventListener("resize", syncLayout);
      window.removeEventListener("pageshow", syncLayout);
    };
  }, []);

  return null;
}
