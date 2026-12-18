"use client";

import { useState, useTransition, type FormEvent } from "react";
import { checkCloud, checkEmail } from "../../actions/domainCheck";
import I from "../../components/ui/I";
import { TOOL_INFO, type ToolItem, type ToolKind, type ToolReport } from "../../lib/domainTools";
import { grade } from "../../lib/siteCheck";
import { Ring } from "./WebsiteCheck";

const DOT = { fail: "bg-red-500", warn: "bg-amber-400", pass: "bg-green-500", info: "bg-brand-500" } as const;
const TAG = {
  fail: { label: "Fix", cls: "bg-red-100 text-red-700" },
  warn: { label: "Improve", cls: "bg-amber-100 text-amber-800" },
  pass: { label: "Passed", cls: "bg-green-100 text-green-700" },
  info: { label: "Found", cls: "bg-brand-50 text-brand-700" },
} as const;
const ORDER = { fail: 0, warn: 1, info: 2, pass: 3 } as const;

/**
 * The Email Setup Checker and the Cloud Hosting Checker: enter a domain, get a report
 * built from its real DNS records and HTTPS answer, with a plain-English fix for each problem.
 */
export default function DomainCheck({
  kind, report, setReport, onFix, attached,
}: {
  kind: ToolKind;
  report: ToolReport | null;
  setReport: (r: ToolReport | null) => void;
  onFix: () => void;
  attached: boolean;
}) {
  const info = TOOL_INFO[kind];
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function run(e: FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const res = await (kind === "email" ? checkEmail : checkCloud)(value);
      if (res.ok) setReport(res.report);
      else { setError(res.error); setReport(null); }
    });
  }

  return (
    <div>
      <form onSubmit={run} className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor={`${kind}-domain`} className="sr-only">{info.label}</label>
        <input
          id={`${kind}-domain`}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          inputMode={kind === "email" ? "email" : "url"}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder={info.placeholder}
          maxLength={300}
          required
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-4 py-3 text-base outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-100 sm:text-sm"
        />
        <button
          type="submit"
          disabled={pending || !value.trim()}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-brand-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-800 disabled:opacity-60"
        >
          {pending ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />Checking…</> : <><I name="search" />{info.button}</>}
        </button>
      </form>
      <p className="mt-2 text-xs text-slate-500">
        Free. Uses your domain&apos;s public records only. Nothing is changed and no login is needed.
        {kind === "email" && " It checks the domain's setup, not whether a particular email address exists."}
      </p>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {pending && !report && (
        <div className="mt-6 space-y-3" aria-hidden>
          {[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />)}
        </div>
      )}

      {report && <Report report={report} onFix={onFix} attached={attached} busy={pending} />}
    </div>
  );
}

function Report({ report, onFix, attached, busy }: { report: ToolReport; onFix: () => void; attached: boolean; busy: boolean }) {
  const g = grade(report.score);
  const fails = report.items.filter((i) => i.status === "fail").length;
  const warns = report.items.filter((i) => i.status === "warn").length;
  const passed = report.items.filter((i) => i.status === "pass").length;
  const groups = [...new Set(report.items.map((i) => i.group))];
  const found = report.kind === "email" ? "Email provider" : "Hosted on";

  return (
    <div className={`mt-6 transition-opacity ${busy ? "opacity-50" : ""}`} aria-live="polite">
      {report.address && (
        <p className="mb-4 flex gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900 ring-1 ring-amber-200">
          <span className="mt-0.5 shrink-0 text-amber-600"><I name="mail" /></span>
          <span>
            You entered <b className="break-all">{report.address}</b>. This report is for the email setup of <b>{report.domain}</b>, which every
            address on it shares. It doesn&apos;t confirm that this mailbox exists: mail servers don&apos;t reveal that to outside checks, so a
            mistyped address shows the same result as a real one.
          </span>
        </p>
      )}
      <div className="flex flex-col gap-5 rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200 sm:flex-row sm:items-center">
        <Ring score={report.score} color={g.ring} />
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{found}</p>
          <p className="text-lg font-extrabold text-slate-900">{report.headline}</p>
          <p className="truncate text-sm font-semibold text-slate-600">{report.domain}</p>
          <p className="mt-1 text-xs text-slate-600">{report.sub}</p>
          <p className="mt-1.5 flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-slate-600 sm:justify-start">
            <span><b className="text-red-600">{fails}</b> to fix</span>
            <span><b className="text-amber-600">{warns}</b> to improve</span>
            <span><b className="text-green-600">{passed}</b> passed</span>
          </p>
        </div>
        {fails + warns > 0 && (
          <button onClick={onFix} className="rounded-lg bg-gold-500 px-4 py-3 text-sm font-bold text-brand-900 transition hover:bg-gold-400 sm:w-52">
            {attached ? "Added to your request ✓" : "Get these fixed"}
          </button>
        )}
      </div>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        {groups.map((grp) => {
          const items = report.items.filter((i) => i.group === grp).sort((a, b) => ORDER[a.status] - ORDER[b.status]);
          const graded = items.filter((i) => i.status !== "info");
          return (
            <section key={grp}>
              <h3 className="flex items-center justify-between text-sm font-bold text-slate-900">
                {grp}
                {graded.length > 0 && <span className="text-xs font-semibold text-slate-500">{graded.filter((i) => i.status === "pass").length}/{graded.length} passed</span>}
              </h3>
              <div className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-xl ring-1 ring-slate-200">
                {items.map((i) => <Row key={i.id} item={i} />)}
              </div>
            </section>
          );
        })}
      </div>
      <p className="mt-5 text-xs text-slate-400">An automatic check of public records. Our team confirms the details before recommending any change.</p>
    </div>
  );
}

function Row({ item }: { item: ToolItem }) {
  return (
    <details className="group bg-white" open={item.status === "fail"}>
      <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-3 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${DOT[item.status]}`} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-800">{item.title}</span>
          {item.value && <span className="block break-words text-xs text-slate-500">{item.value}</span>}
        </span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${TAG[item.status].cls}`}>{TAG[item.status].label}</span>
        <span className="mt-0.5 text-slate-400 transition group-open:rotate-180" aria-hidden>▾</span>
      </summary>
      <div className="space-y-2 px-4 pb-4 pl-9 text-sm leading-relaxed text-slate-600">
        <p><span className="font-semibold text-slate-800">Why it matters: </span>{item.why}</p>
        {item.fix && <p><span className="font-semibold text-slate-800">How to fix: </span>{item.fix}</p>}
      </div>
    </details>
  );
}
