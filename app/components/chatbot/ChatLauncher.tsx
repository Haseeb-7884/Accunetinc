"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// The chat window (and its answer bank) only downloads after the first click,
// so the chatbot adds almost nothing to the page's initial load.
const ChatPanel = dynamic(() => import("./ChatPanel"), { ssr: false });

// Pages with their own service assistant don't show the general chat as well.
const HIDDEN = [/^\/services\//, /^\/tools\/(website|email|cloud)-check/];

export default function ChatLauncher() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [nudge, setNudge] = useState(false);
  const pathname = usePathname() ?? "";
  const hidden = HIDDEN.some((r) => r.test(pathname));

  // A small "Need help?" bubble appears once, a few seconds after load.
  useEffect(() => {
    const t = setTimeout(() => setNudge(true), 6000);
    return () => clearTimeout(t);
  }, []);

  const toggle = () => {
    setLoaded(true);
    setNudge(false);
    setOpen((o) => !o);
  };

  if (hidden) return null;

  return (
    <>
      {loaded && <ChatPanel open={open} onClose={() => setOpen(false)} />}

      <div className="fixed right-4 bottom-4 z-[55] flex items-end gap-3 sm:right-6 sm:bottom-6 [.menu-open_&]:hidden">
        {nudge && !open && (
          <button
            type="button"
            onClick={toggle}
            className="animate-fade-up mb-2 hidden rounded-2xl rounded-br-sm bg-white px-4 py-2.5 text-sm font-medium text-ink shadow-xl shadow-brand-950/20 sm:block"
          >
            Need help? Ask me anything 👋
          </button>
        )}
        <button
          type="button"
          onClick={toggle}
          aria-label={open ? "Close chat" : "Open chat assistant"}
          aria-expanded={open}
          className={`grid h-14 w-14 place-items-center rounded-full bg-gold-500 text-brand-900 shadow-xl shadow-brand-950/30 transition-transform duration-200 hover:scale-105 focus:outline-none focus-visible:ring-4 focus-visible:ring-gold-400/50 ${
            open ? "max-sm:hidden" : ""
          }`}
        >
          {open ? (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          ) : (
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z" />
              <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" strokeWidth="3" />
            </svg>
          )}
        </button>
      </div>
    </>
  );
}
