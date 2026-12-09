"use client";

import { useEffect } from "react";

/**
 * Fades elements marked with data-reveal in as they scroll into view.
 * One IntersectionObserver for the whole page; animation is pure CSS
 * (opacity + transform), so it runs on the GPU and never triggers layout.
 * Content stays visible if JavaScript is off or the visitor prefers reduced motion.
 */
export default function Reveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    root.classList.add("reveal-ready");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // Also reveal anything already scrolled past (fast scrolls, jump links).
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0 },
    );
    document.querySelectorAll("[data-reveal]").forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  return null;
}
