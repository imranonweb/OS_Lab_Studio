"use client";

import { useEffect, useRef } from "react";

/**
 * Smoothly brings the results/animation block into view after a user-initiated
 * run. Does nothing when the block is already comfortably visible, or on the
 * initial automatic load (token === 0).
 */
export function useScrollToResults(token: number) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (token === 0) return;

    const frame = window.requestAnimationFrame(() => {
      const el = ref.current;
      if (!el || typeof el.scrollIntoView !== "function") return;

      const top = el.getBoundingClientRect().top;
      const needsScroll = top > 120 || top < 0;
      if (!needsScroll) return;

      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [token]);

  return ref;
}
