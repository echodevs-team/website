"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

export interface SectionRailLink {
  id: string;
  label: string;
}

interface SectionBoundary {
  top: number;
}

/** Keep the current indicator through a small boundary band so sub-pixel
 * scrolling and anchor placement cannot make two sections alternate. */
const BOUNDARY_TOLERANCE = 8;

/**
 * Deterministic active-section selection from viewport-relative section tops.
 * The last section whose top has crossed the probe line owns the indicator;
 * `previous` is retained for a few pixels around a boundary.
 */
export function resolveActiveSection(
  sections: readonly SectionBoundary[],
  probeLine: number,
  previous: number | null,
): number {
  if (sections.length === 0) return 0;
  let candidate = 0;
  for (let index = 1; index < sections.length; index += 1) {
    if (sections[index].top <= probeLine) candidate = index;
  }
  if (previous === null || previous < 0 || previous >= sections.length || previous === candidate) {
    return candidate;
  }
  // Just crossed into the next section: wait until it clearly owns the probe.
  if (candidate === previous + 1 && probeLine - sections[candidate].top < BOUNDARY_TOLERANCE) return previous;
  // Just crossed back out of the current section: wait until it clearly does not.
  if (candidate === previous - 1 && sections[previous].top - probeLine < BOUNDARY_TOLERANCE) return previous;
  return candidate;
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function clampProbeOffset(viewportHeight: number): number {
  return Math.min(Math.max(viewportHeight * 0.2, 96), 200);
}

/** Reference-style vertical section rail with a single active indicator. */
export function SectionRail({ links, label }: { links: readonly SectionRailLink[]; label: string }) {
  const [active, setActive] = useState(0);
  const activeIndex = useRef(0);
  const frame = useRef<number | null>(null);

  useIsomorphicLayoutEffect(() => {
    const sections = links.map(({ id }) => document.getElementById(id));
    if (sections.some((section) => section === null)) return;
    const elements = sections as HTMLElement[];
    let disposed = false;

    const requestFrame = (callback: FrameRequestCallback): number =>
      window.requestAnimationFrame ? window.requestAnimationFrame(callback) : window.setTimeout(callback, 0);
    const cancelFrame = (handle: number): void => {
      if (window.cancelAnimationFrame) window.cancelAnimationFrame(handle);
      else window.clearTimeout(handle);
    };

    const commit = (index: number) => {
      if (index === activeIndex.current) return;
      activeIndex.current = index;
      setActive(index);
    };

    // A direct hash (including a restored scroll position) names its target;
    // the browser applies the matching scroll before the first measurement.
    const hashIndex = links.findIndex(({ id }) => id === window.location.hash.slice(1));
    let hashPending = hashIndex >= 0;
    if (hashPending) commit(hashIndex);

    const measure = () => {
      if (disposed) return;
      if (hashPending) {
        commit(hashIndex);
        return;
      }
      const scrolling = document.scrollingElement ?? document.documentElement;
      const viewportHeight = window.innerHeight;
      const header = document.querySelector<HTMLElement>(".site-header");
      const headerHeight = header?.getBoundingClientRect().height ?? 0;
      const probeLine = headerHeight + clampProbeOffset(viewportHeight);
      const atBottom = scrolling.scrollHeight - viewportHeight > 2
        && window.scrollY + viewportHeight >= scrolling.scrollHeight - 2;
      if (atBottom) {
        commit(elements.length - 1);
        return;
      }
      const boundaries = elements.map((section) => ({ top: section.getBoundingClientRect().top }));
      commit(resolveActiveSection(boundaries, probeLine, activeIndex.current));
    };

    let pendingFrame = false;
    const schedule = () => {
      if (disposed || pendingFrame) return;
      pendingFrame = true;
      frame.current = requestFrame(() => {
        pendingFrame = false;
        frame.current = null;
        measure();
      });
    };

    // IntersectionObserver reports section crossings; the geometric probe below
    // still decides the single active section, so multiple visible sections and
    // short sections stay deterministic.
    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver === "function") {
      observer = new IntersectionObserver(schedule, {
        rootMargin: "0px 0px -35% 0px",
        threshold: [0, 0.25, 0.5, 0.75, 1],
      });
      for (const section of elements) observer.observe(section);
    }

    const onScroll = () => {
      hashPending = false;
      schedule();
    };
    const onHashChange = () => {
      hashPending = false;
      schedule();
    };
    const onViewportChange = () => schedule();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("pageshow", onViewportChange);
    window.addEventListener("load", onViewportChange);
    if (document.fonts) void document.fonts.ready.then(onViewportChange, () => undefined);
    schedule();

    return () => {
      disposed = true;
      pendingFrame = false;
      if (frame.current !== null) {
        cancelFrame(frame.current);
        frame.current = null;
      }
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("pageshow", onViewportChange);
      window.removeEventListener("load", onViewportChange);
    };
  }, [links]);

  return <nav className="section-rail" aria-label={label}>
    {links.map((link, index) => <a
      key={link.id}
      href={`#${link.id}`}
      aria-label={link.label}
      aria-current={active === index ? "location" : undefined}
    ><span aria-hidden="true" /><span className="rail-label">{link.label}</span></a>)}
  </nav>;
}
