"use client";

import { useState, useTransition, type FormEvent } from "react";
import { checkWebsite } from "../../actions/siteCheck";
import I from "../../components/ui/I";
import { CATEGORIES, CHECKS, grade, problems, type CheckId, type CheckItem, type SiteReport } from "../../lib/siteCheck";

const DOT = { fail: "bg-red-500", warn: "bg-amber-400", pass: "bg-green-500" } as const;
const TAG = {
  fail: { label: "Fix", cls: "bg-red-100 text-red-700" },
  warn: { label: "Improve", cls: "bg-amber-100 text-amber-800" },
  pass: { label: "Passed", cls: "bg-green-100 text-green-700" },
} as const;

/** The Website Checker tab: enter an address, get a plain-English report. */
export default function WebsiteCheck({
  report, setReport, onAsk, onFix, attached,
}: {
  report: SiteReport | null;
  setReport: (r: SiteReport | null) => void;
  onAsk: (id?: CheckId) => void;
  onFix: () => void;
  attached: boolean;
}) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function run(e: FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const res = await checkWebsite(url);
      if (res.ok) setReport(res.report);
      else { setError(res.error); setReport(null); }
    });
  }

  return (
    <div>
      <form onSubmit={run} className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="site-url" className="sr-only">Website address</label>
        <input
          id="site-url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          inputMode="url"
          autoComplete="url"
          placeholder="yourbusiness.com"
          maxLength={300}
          required
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-4 py-3 text-base outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-100 sm:text-sm"
        />
        <button
          type="submit"
          disabled={pending || !url.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-800 disabled:opacity-60"
        >
          {pending ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />Checking…</> : <><I name="search" />Analyze</>}
        </button>
      </form>
      <p className="mt-2 text-xs text-slate-500">Free. Checks the security, search (SEO), speed and mobile basics of one page in about 10 seconds.</p>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {pending && !report && (
        <div className="mt-6 space-y-3" aria-hidden>
          {[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />)}
        </div>
      )}

      {report && <Report report={report} onAsk={onAsk} onFix={onFix} attached={attached} busy={pending} />}
    </div>
  );
}

function Report({ report, onAsk, onFix, attached, busy }: { report: SiteReport; onAsk: (id?: CheckId) => void; onFix: () => void; attached: boolean; busy: boolean }) {
  const g = grade(report.score);
  const list = problems(report);
  const fails = list.filter((i) => i.status === "fail").length;
  const warns = list.length - fails;
  const passed = report.items.length - list.length;
  const host = new URL(report.finalUrl).host;

  return (
    <div className={`mt-6 transition-opacity ${busy ? "opacity-50" : ""}`} aria-live="polite">
      <div className="flex flex-col gap-5 rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200 sm:flex-row sm:items-center">
        <Ring score={report.score} color={g.ring} />
        <div className="min-w-0 flex-1">
          <p className={`text-lg font-extrabold ${g.cls}`}>{g.label}</p>
          <p className="truncate text-sm font-semibold text-slate-800">{host}</p>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
            <span><b className="text-red-600">{fails}</b> to fix</span>
            <span><b className="text-amber-600">{warns}</b> to improve</span>
            <span><b className="text-green-600">{passed}</b> passed</span>
          </p>
        </div>
        <div className="grid gap-2 sm:w-52">
          <button onClick={onFix} className="rounded-lg bg-gold-500 px-4 py-2.5 text-sm font-bold text-brand-900 transition hover:bg-gold-400">
            {attached ? "Added to your request ✓" : "Get these fixed"}
          </button>
          <button onClick={() => onAsk()} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-brand-600 hover:text-brand-700">
            Ask the assistant
          </button>
        </div>
      </div>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2 2xl:grid-cols-4">
        {CATEGORIES.map((cat) => {
          const items = report.items.filter((i) => CHECKS[i.id].category === cat);
          if (!items.length) return null;
          const bad = items.filter((i) => i.status !== "pass").sort((a, b) => Number(a.status !== "fail") - Number(b.status !== "fail"));
          const good = items.filter((i) => i.status === "pass");
          return (
            <section key={cat}>
              <h3 className="flex items-center justify-between text-sm font-bold text-slate-900">
                {cat}
                <span className="text-xs font-semibold text-slate-500">{good.length}/{items.length} passed</span>
              </h3>
              <div className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-xl ring-1 ring-slate-200">
                {bad.map((i) => <Problem key={i.id} item={i} onAsk={onAsk} />)}
                {good.length > 0 && (
                  <details className="group bg-white">
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 text-sm text-slate-600 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT.pass}`} aria-hidden />
                      {good.length} check{good.length > 1 ? "s" : ""} passed
                      <span className="ml-auto text-slate-400 transition group-open:rotate-180" aria-hidden>▾</span>
                    </summary>
                    <ul className="space-y-1.5 px-4 pb-3 pl-9">
                      {good.map((i) => (
                        <li key={i.id} className="text-xs text-slate-500"><span className="font-semibold text-slate-700">{CHECKS[i.id].title}:</span> {CHECKS[i.id].good}{i.value ? ` (${i.value})` : ""}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            </section>
          );
        })}
      </div>
      <p className="mt-5 text-xs text-slate-400">An automatic first check of one page. Our team reviews the whole site before recommending any work.</p>
    </div>
  );
}

function Problem({ item, onAsk }: { item: CheckItem; onAsk: (id?: CheckId) => void }) {
  const info = CHECKS[item.id];
  return (
    <details className="group bg-white">
      <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-3 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${DOT[item.status]}`} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-800">{info.title}</span>
          {item.value && <span className="block break-words text-xs text-slate-500">{item.value}</span>}
        </span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${TAG[item.status].cls}`}>{TAG[item.status].label}</span>
        <span className="mt-0.5 text-slate-400 transition group-open:rotate-180" aria-hidden>▾</span>
      </summary>
      <div className="space-y-2 px-4 pb-4 pl-9 text-sm leading-relaxed text-slate-600">
        <p><span className="font-semibold text-slate-800">Why it matters: </span>{info.why}</p>
        <p><span className="font-semibold text-slate-800">How to fix: </span>{info.fix}</p>
        <button onClick={() => onAsk(item.id)} className="text-xs font-bold text-brand-700 hover:underline">Ask the assistant about this →</button>
      </div>
    </details>
  );
}

export function Ring({ score, color }: { score: number; color: string }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-24 w-24 shrink-0 self-center sm:self-auto">
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="40" cy="40" r={r} fill="none" stroke="#e2e8f0" strokeWidth="7" />
        <circle cx="40" cy="40" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} className="transition-[stroke-dashoffset] duration-700" />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-center">
        <span><span className="block text-2xl font-extrabold leading-none text-slate-900">{score}</span><span className="text-[10px] font-semibold text-slate-500">/ 100</span></span>
      </span>
    </div>
  );
}
