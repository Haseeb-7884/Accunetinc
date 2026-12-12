import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

const tools = [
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
    text: "Practical guides on security, troubleshooting, Google Workspace and VoIP from our team.",
    cta: "Read the guides",
    icon: (
      <Icon>
        <path d="M4 5a2 2 0 012-2h12v16H6a2 2 0 00-2 2V5z" />
        <path d="M4 19a2 2 0 012-2h12M8 7h6M8 11h6" />
      </Icon>
    ),
  },
];

export default function ToolsHub() {
  return (
    <section id="it-tools" className="bg-white pb-20 sm:pb-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div data-reveal className="flex flex-col items-start justify-between gap-6 border-t border-slate-200 pt-16 sm:pt-20 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">IT tools & resources</p>
            <h2 className="mt-3 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">Everything you need to get IT help, in one place</h2>
            <span className="mt-5 block h-1 w-14 rounded-full bg-gold-500" aria-hidden />
          </div>
          <p className="max-w-md text-slate-600">
            Open a ticket, get remote help, check your system or learn a quick fix. Free for our customers and visitors.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {tools.map((t, i) => (
            <div key={t.title} data-reveal style={delay(i * 80)} className="flex">
              <Link
                href={t.href}
                className="group flex w-full flex-col rounded-2xl bg-brand-50 p-6 ring-1 ring-brand-100 transition duration-300 hover:-translate-y-1 hover:bg-brand-700 hover:text-white hover:shadow-xl hover:shadow-brand-700/20 sm:p-7"
              >
                <div className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-white text-brand-700 shadow-sm transition group-hover:bg-gold-500 group-hover:text-brand-900">
                    {t.icon}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-700 transition group-hover:bg-white/15 group-hover:text-gold-400">
                    {t.tag}
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-bold">{t.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 transition group-hover:text-white/80">{t.text}</p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 transition group-hover:text-gold-400">
                  {t.cta} <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
                </span>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
