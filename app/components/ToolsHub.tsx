"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

type Tool = { href: string; title: string; tag: string; text: string; cta: string; icon: ReactNode };

/** Free checkers: each one gives a real report and a plain-English fix for every problem. */
const checkers: Tool[] = [
  {
    href: "/tools/website-check",
    title: "Website Checker",
    tag: "Free tool",
    text: "Find what's holding your website back: security, Google (SEO), speed and mobile basics, each explained in plain words with a fix.",
    cta: "Analyze my website",
    icon: (
      <Icon>
        <rect x="3" y="4" width="18" height="14" rx="2" />
        <path d="M3 8h18M10 15l1.5 1.5L15 13" />
      </Icon>
    ),
  },
  {
    href: "/tools/email-check",
    title: "Email Setup Checker",
    tag: "New · Free",
    text: "See who hosts your business email and check the MX, SPF, DKIM and DMARC records that keep it out of spam and stop others sending as you.",
    cta: "Check my email setup",
    icon: (
      <Icon>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 7l9 6 9-6" />
      </Icon>
    ),
  },
  {
    href: "/tools/cloud-check",
    title: "Cloud Hosting Checker",
    tag: "New · Free",
    text: "Find where your site runs (AWS, Google Cloud, Azure and more) and check its SSL certificate, HTTPS, HTTP/2, CDN, speed and DNS.",
    cta: "Check my hosting",
    icon: (
      <Icon>
        <path d="M7 18a4 4 0 01-.6-8 6 6 0 0111.4-1.5A4.5 4.5 0 0117.5 18H7z" />
        <path d="M10 14l1.5 1.5L15 12" />
      </Icon>
    ),
  },
];

/** Ways to get help from the team. */
const help: Tool[] = [
  {
    href: "/help-desk",
    title: "Help Desk",
    tag: "Open a ticket",
    text: "Report a problem in a minute. Choose a category and priority, and we'll track it to a fix.",
    cta: "Submit a ticket",
    icon: (
      <Icon>
        <path d="M4 5h16v10H8l-4 4V5z" />
        <path d="M8 9h8M8 12h5" />
      </Icon>
    ),
  },
  {
    href: "/#remote-support",
    title: "Remote Support",
    tag: "Fix it remotely",
    text: "A technician connects to your computer securely, with your permission, and fixes it while you watch.",
    cta: "Book a session",
    icon: (
      <Icon>
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4M9 10l2 2 4-4" />
      </Icon>
    ),
  },
  {
    href: "/tools/system-check",
    title: "System Check",
    tag: "Free tool",
    text: "See your device, browser and connection details instantly, and attach them to a ticket.",
    cta: "Run the check",
    icon: (
      <Icon>
        <path d="M3 12h4l3-8 4 16 3-8h4" />
      </Icon>
    ),
  },
  {
    href: "/insights",
    title: "IT Insights",
    tag: "Tips & guides",
    text: "Practical guides on security, troubleshooting, Google Workspace and Microsoft 365 from our team.",
    cta: "Read the guides",
    icon: (
      <Icon>
        <path d="M4 5a2 2 0 012-2h12v16H6a2 2 0 00-2 2V5z" />
        <path d="M4 19a2 2 0 012-2h12M8 7h6M8 11h6" />
      </Icon>
    ),
  },
];


/** One compact row: icon, name and tag, a line of text, and an arrow. */
function Row({ t, dark }: { t: Tool; dark?: boolean }) {
  return (
    <Link
      href={t.href}
      className={`group flex items-center gap-4 rounded-2xl p-4 transition ${
        dark ? "bg-white/[0.07] ring-1 ring-white/10 hover:bg-white/[0.13]" : "bg-white ring-1 ring-brand-100 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand-700/10 hover:ring-brand-600/40"
      }`}
    >
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition [&_svg]:h-[22px] [&_svg]:w-[22px] ${dark ? "bg-white/10 text-gold-400 group-hover:bg-gold-500 group-hover:text-brand-900" : "bg-brand-50 text-brand-700 group-hover:bg-brand-700 group-hover:text-gold-500"}`}>
        {t.icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={`font-bold ${dark ? "text-white" : "text-slate-900"}`}>{t.title}</span>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${dark ? "bg-white/10 text-gold-400" : "bg-brand-50 text-brand-700"}`}>{t.tag}</span>
        </span>
        <span className={`mt-1 line-clamp-2 text-sm leading-relaxed ${dark ? "text-white/70" : "text-slate-600"}`}>{t.text}</span>
        <span className="sr-only">{t.cta}</span>
      </span>
      <span aria-hidden className={`shrink-0 text-lg font-bold transition-transform group-hover:translate-x-1 ${dark ? "text-gold-400" : "text-brand-700"}`}>→</span>
    </Link>
  );
}

const PANELS = {
  checkers: { label: "Free checkers", count: checkers.length },
  help: { label: "Get help", count: help.length },
} as const;

/**
 * Two separate blocks side by side on wide screens: free self-service checkers, and help
 * from our team. On phones they share one spot with a switch, so the page doesn't get longer.
 */
export default function ToolsHub() {
  const [panel, setPanel] = useState<keyof typeof PANELS>("checkers");

  return (
    <section id="it-tools" className="bg-white pb-16 sm:pb-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div data-reveal className="flex flex-col items-start justify-between gap-5 border-t border-slate-200 pt-14 sm:pt-20 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">IT tools & resources</p>
            <h2 className="mt-3 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">Everything you need to get IT help, in one place</h2>
            <span className="mt-5 block h-1 w-14 rounded-full bg-gold-500" aria-hidden />
          </div>
          <p className="max-w-md text-slate-600">
            Check your website, email or hosting yourself in seconds, or hand it to our team. Free for our customers and visitors.
          </p>
        </div>

        {/* Phones and tablets: switch between the two blocks. */}
        <div role="tablist" aria-label="IT tools" className="mt-8 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 lg:hidden">
          {(Object.keys(PANELS) as (keyof typeof PANELS)[]).map((k) => (
            <button
              key={k}
              role="tab"
              aria-selected={panel === k}
              aria-controls={`tools-${k}`}
              onClick={() => setPanel(k)}
              className={`rounded-lg px-3 py-2.5 text-sm font-bold transition ${panel === k ? "bg-white text-brand-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              {PANELS[k].label} <span className="font-semibold text-slate-400">({PANELS[k].count})</span>
            </button>
          ))}
        </div>

        <div data-reveal className="mt-4 grid gap-6 lg:mt-12 lg:grid-cols-2 lg:gap-8">
          <div id="tools-checkers" role="tabpanel" className={`${panel === "checkers" ? "" : "max-lg:hidden"} flex-col rounded-3xl bg-brand-50/70 p-4 ring-1 ring-brand-100 sm:p-7 lg:flex`}>
            <div className="mb-5 flex items-end justify-between gap-4 px-1">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 sm:text-xl">Free checkers</h3>
                <p className="mt-0.5 text-sm text-slate-500">An instant report with a plain-English fix for every problem.</p>
              </div>
              <span className="hidden shrink-0 rounded-full bg-gold-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-900 sm:inline">Do it yourself</span>
            </div>
            <div className="grid flex-1 auto-rows-fr gap-3">
              {checkers.map((t) => <Row key={t.title} t={t} />)}
            </div>
          </div>

          <div id="tools-help" role="tabpanel" className={`${panel === "help" ? "" : "max-lg:hidden"} flex-col rounded-3xl bg-brand-700 p-4 text-white shadow-2xl shadow-brand-700/20 sm:p-7 lg:flex`}>
            <div className="mb-5 flex items-end justify-between gap-4 px-1">
              <div>
                <h3 className="text-lg font-extrabold sm:text-xl">Get help from our team</h3>
                <p className="mt-0.5 text-sm text-white/65">Real people, usually within one business day.</p>
              </div>
              <span className="hidden shrink-0 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-gold-400 sm:inline">We do it</span>
            </div>
            <div className="grid flex-1 auto-rows-fr gap-3">
              {help.map((t) => <Row key={t.title} t={t} dark />)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
