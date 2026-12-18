import type { CSSProperties } from "react";
import { AcceptsPayPal } from "./paypal/PayPalLogo";
import { PLANS, SUPPORT_APP } from "./remoteSupportConfig";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

const fixes = [
  "Slow or freezing computer",
  "Virus & malware removal",
  "Software errors & crashes",
  "Email & Outlook / Gmail setup",
  "Printer & driver problems",
  "Software install & updates",
  "Google Workspace & Microsoft 365",
  "Backups & data safety",
];

const steps = [
  { title: "Book & pay", text: "Choose a session or plan and pay securely online." },
  { title: "Download the app", text: `Install the small ${SUPPORT_APP.name} support app on your computer.` },
  { title: "Share your code", text: "Read us the session code. You watch everything and can end the session at any time." },
  { title: "We fix it", text: "Our technician solves the problem. If it needs more time, we ask you first." },
];

const promises = [
  "We only connect when you share your session code, and you see everything we do.",
  "You can disconnect at any moment with one click.",
  "We only open what's needed for the fix, and we never store your files or passwords.",
  "Access ends when the session ends. Nothing stays open afterward.",
  "Extra work only happens after you approve and pay for it.",
];

function Check({ className = "" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={`mt-0.5 shrink-0 ${className}`} aria-hidden>
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

export default function RemoteSupport() {
  return (
    <section id="remote-support" className="bg-brand-50 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        {/* Intro */}
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div data-reveal>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">Remote IT support</p>
            <h2 className="mt-3 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">
              Computer trouble? We&apos;ll fix it remotely.
            </h2>
            <span className="mt-5 block h-1 w-14 rounded-full bg-gold-500" aria-hidden />
            <p className="mt-6 text-base leading-relaxed text-slate-600 sm:text-lg">
              No need to bring your computer in. With your permission, our technician connects to your computer over a
              secure connection and fixes software problems while you watch.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#support-plans" className="rounded-md bg-brand-700 px-7 py-4 text-center text-sm font-bold uppercase tracking-wider text-white transition hover:bg-brand-800">
                Book a session
              </a>
              <a
                href={SUPPORT_APP.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-md border border-brand-700/30 bg-white px-7 py-4 text-sm font-bold uppercase tracking-wider text-brand-700 transition hover:border-brand-700"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
                </svg>
                Download support app
              </a>
            </div>
          </div>

          <div data-reveal style={delay(150)} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-brand-700/5 sm:p-8">
            <h3 className="text-base font-bold">What we can fix remotely</h3>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {fixes.map((f) => (
                <li key={f} className="flex gap-2.5 text-sm text-ink/85">
                  <Check className="text-brand-700" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* How it works */}
        <ol className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {steps.map((s, i) => (
            <li key={s.title} data-reveal style={delay(i * 100)} className="relative rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-gold-500 text-sm font-extrabold text-brand-900">{i + 1}</span>
              <h3 className="mt-4 font-bold">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.text}</p>
            </li>
          ))}
        </ol>

        {/* Pricing */}
        <div id="support-plans" className="mt-20 scroll-mt-24">
          <div data-reveal className="mx-auto max-w-2xl text-center">
            <h3 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Simple, upfront pricing</h3>
            <p className="mt-3 text-slate-600">Pay for one fix, add time when a job needs it, or stay covered every month.</p>
          </div>

          <div className="mt-10 grid items-stretch gap-6 md:grid-cols-3">
            {PLANS.map((p, i) => (
              <div key={p.id} data-reveal style={delay(i * 100)} className="flex">
                <article
                  className={`relative flex w-full flex-col rounded-2xl p-7 transition duration-300 hover:-translate-y-1 ${
                    p.featured
                      ? "bg-brand-700 text-white shadow-2xl shadow-brand-700/30 md:-my-3 md:py-10"
                      : "bg-white shadow-sm ring-1 ring-slate-200 hover:shadow-xl hover:shadow-brand-700/10"
                  }`}
                >
                  {p.featured && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gold-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-900">
                      Best value
                    </span>
                  )}
                  <h4 className="text-lg font-bold">{p.name}</h4>
                  <p className={`mt-1 text-sm ${p.featured ? "text-white/70" : "text-slate-500"}`}>{p.description}</p>
                  <p className="mt-6 flex items-baseline gap-1.5">
                    <span className={`text-4xl font-extrabold ${p.featured ? "text-gold-500" : "text-brand-700"}`}>{p.price}</span>
                    <span className={`text-sm ${p.featured ? "text-white/70" : "text-slate-500"}`}>{p.unit}</span>
                  </p>
                  <ul className="mt-6 flex-1 space-y-3">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2.5 text-sm">
                        <Check className={p.featured ? "text-gold-500" : "text-brand-700"} />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <a
                    href={p.payUrl}
                    {...(p.payUrl.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={`mt-8 rounded-md px-6 py-3.5 text-center text-sm font-bold uppercase tracking-wider transition ${
                      p.featured ? "bg-gold-500 text-brand-900 hover:bg-gold-400" : "bg-brand-700 text-white hover:bg-brand-800"
                    }`}
                  >
                    {p.cta}
                  </a>
                  <AcceptsPayPal light={p.featured} text={p.id === "care" ? "Monthly via PayPal or card" : "PayPal or any card"} className="mt-3 justify-center" />
                </article>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-slate-500">
            Prices in USD. Hardware repairs aren&apos;t covered by remote support. Pay securely with PayPal, or with any debit or credit card through PayPal checkout.
          </p>
        </div>

        {/* Consent & privacy */}
        <div data-reveal className="mt-16 grid gap-6 rounded-2xl border border-brand-600/20 bg-white p-6 sm:p-8 lg:grid-cols-[auto_1fr] lg:gap-10">
          <div className="flex items-center gap-4 lg:flex-col lg:items-start">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-700 text-gold-500">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
            </span>
            <div>
              <h3 className="font-bold">Your consent and privacy</h3>
              <p className="text-sm text-slate-500 lg:mt-1 lg:max-w-[14rem]">You stay in control from start to finish.</p>
            </div>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {promises.map((t) => (
              <li key={t} className="flex gap-2.5 text-sm text-ink/85">
                <Check className="text-green-600" />
                {t}
              </li>
            ))}
            <li className="flex gap-2.5 text-sm text-ink/85">
              <Check className="text-green-600" />
              Only the owner of the computer, or someone they authorize, may start a session.
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
