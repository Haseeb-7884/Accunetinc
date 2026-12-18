"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Fades sections in once as they come into view. It plays on a short timer instead of
 * following the scroll position, so content never trails behind the finger or mouse
 * wheel. Anything that has reached the screen (or was jumped past with a link) is shown,
 * so nothing can stay hidden. Without JavaScript nothing is hidden at all: the
 * "reveal-on" class is only added here.
 */
export default function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pending = new Set<Element>();
    const add = (scope: ParentNode) => scope.querySelectorAll("[data-reveal]:not(.is-in)").forEach((el) => pending.add(el));

    // Already on screen (or above it) when the page opens: shown as is, no animation.
    add(document);
    for (const el of pending) {
      if (el.getBoundingClientRect().top < window.innerHeight) {
        el.classList.add("is-in", "no-anim");
        pending.delete(el);
      }
    }
    document.documentElement.classList.add("reveal-on");

    let frame = 0;
    const check = () => {
      frame = 0;
      const limit = window.innerHeight * 0.92;
      // Read every position first, then change classes, so the browser lays out once.
      const show: Element[] = [];
      for (const el of pending) {
        if (!el.isConnected) pending.delete(el);
        else if (el.getBoundingClientRect().top < limit) show.push(el);
      }
      for (const el of show) { el.classList.add("is-in"); pending.delete(el); }
    };
    const schedule = () => { if (!frame && pending.size) frame = requestAnimationFrame(check); };

    // Sections that stream in after the first paint.
    const mo = new MutationObserver((list) => {
      for (const m of list) m.addedNodes.forEach((n) => { if (n instanceof Element) { if (n.matches("[data-reveal]:not(.is-in)")) pending.add(n); add(n); } });
      schedule();
    });
    mo.observe(document.body, { childList: true, subtree: true });

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  return null;
}
