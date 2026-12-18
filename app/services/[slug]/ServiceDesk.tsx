"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { submitOnboarding } from "../../actions/forms";
import { toast } from "../../components/ui/toast";
import I from "../../components/ui/I";
import { EMAIL } from "../../lib/site";
import { AcceptsPayPal } from "../../components/paypal/PayPalLogo";
import CopyRef from "../../components/CopyRef";
import { guideFor, looksLikeProblem, matchQuestion, type DiagResult, type Field, type Guide, type QA } from "../../lib/serviceGuides";
import { CHECKS, grade, problems, reportSummary, type CheckId, type SiteReport } from "../../lib/siteCheck";
import WebsiteCheck from "./WebsiteCheck";
import DomainCheck from "./DomainCheck";
import { TOOL_FOR_GUIDE, TOOL_INFO, toolSummary, type ToolKind, type ToolReport } from "../../lib/domainTools";

const input =
  "w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-base sm:text-sm text-ink placeholder:text-slate-400 outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-100";

const LEVEL: Record<DiagResult["level"], { label: string; cls: string }> = {
  quick: { label: "You can likely fix this", cls: "bg-green-100 text-green-800" },
  team: { label: "Our team should look", cls: "bg-amber-100 text-amber-800" },
  urgent: { label: "Urgent", cls: "bg-red-100 text-red-700" },
};

export type Tab = "start" | "analyze" | "ask" | "check";

const TAB_INFO: Record<Tab, { label: string; short: string; icon: string }> = {
  start: { label: "Get started", short: "Start", icon: "M5 12h14M13 6l6 6-6 6" },
  analyze: { label: "Analyze my website", short: "Analyze", icon: "M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4" },
  ask: { label: "Ask a question", short: "Ask", icon: "M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z" },
  check: { label: "Check an issue", short: "Check", icon: "M9 12l2 2 4-4M12 3a9 9 0 100 18 9 9 0 000-18z" },
};

// Links like #ask or #analyze open that tab (used by the hero buttons and other pages).
const HASH: Record<string, Tab> = { start: "start", onboarding: "start", analyze: "analyze", "website-check": "analyze", ask: "ask", assistant: "ask", check: "check" };

/** Answers about each website check, so the assistant can explain the report. */
const CHECK_QA: QA[] = (Object.keys(CHECKS) as CheckId[]).map((id) => ({
  q: `What is "${CHECKS[id].title}"?`,
  keywords: CHECKS[id].keywords,
  a: `${CHECKS[id].why}\n\nHow to fix it: ${CHECKS[id].fix}`,
}));

type Inject = { q: string; a: string; note?: string; n: number };

/**
 * Everything a visitor can do on a service page, in one card with tabs: get started
 * (onboarding), analyze their website, ask the service assistant, or check an issue.
 * All tabs stay mounted, so switching never loses a half-filled form or the chat.
 */
export default function ServiceDesk({ slug, title, start = "start", analyzer }: { slug: string; title: string; start?: Tab; analyzer?: boolean }) {
  const base = guideFor(slug, title);
  const withAnalyzer = analyzer ?? base.key === "website";
  const guide = useMemo<Guide>(() => (withAnalyzer ? { ...base, qa: [...base.qa, ...CHECK_QA] } : base), [base, withAnalyzer]);
  // The website guide has the Website Checker; other services get their own mini tool.
  const tool: ToolKind | undefined = withAnalyzer ? undefined : TOOL_FOR_GUIDE[base.key];
  const hasTool = withAnalyzer || !!tool;
  const tabs: Tab[] = hasTool ? ["start", "analyze", "ask", "check"] : ["start", "ask", "check"];
  const tabInfo = (t: Tab) => (t === "analyze" && tool ? { ...TAB_INFO.analyze, label: TOOL_INFO[tool].tab, short: TOOL_INFO[tool].short } : TAB_INFO[t]);

  const [tab, setTab] = useState<Tab>(start);
  const [diagnosis, setDiagnosis] = useState("");
  const [question, setQuestion] = useState("");
  const [report, setReport] = useState<SiteReport | null>(null);
  const [reportAttached, setReportAttached] = useState(false);
  const [toolReport, setToolReport] = useState<ToolReport | null>(null);
  const [toolAttached, setToolAttached] = useState(false);
  const [inject, setInject] = useState<Inject | null>(null);
  const card = useRef<HTMLDivElement>(null);

  function open(t: Tab, scroll = true) {
    setTab(t);
    if (scroll) requestAnimationFrame(() => card.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  useEffect(() => {
    const fromHash = () => {
      const t = HASH[window.location.hash.slice(1)];
      if (t && tabs.includes(t)) open(t);
    };
    // Same-page links such as the hero buttons, even when the hash is already set.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a[href^='#']");
      const t = a && HASH[a.getAttribute("href")!.slice(1)];
      if (!t || !tabs.includes(t)) return;
      e.preventDefault();
      history.replaceState(null, "", `#${a.getAttribute("href")!.slice(1)}`);
      open(t);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    document.addEventListener("click", onClick);
    return () => { window.removeEventListener("hashchange", fromHash); document.removeEventListener("click", onClick); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tabs only change with the service
  }, [hasTool]);

  function askAbout(id?: CheckId) {
    const n = Date.now();
    if (id) {
      const info = CHECKS[id];
      const item = report?.items.find((i) => i.id === id);
      setInject({
        n,
        q: `How do I fix "${info.title}"?`,
        note: `About: ${info.title}`,
        a: `${item?.value ? `On your site: ${item.value}.\n\n` : ""}${info.why}\n\nHow to fix it: ${info.fix}\n\nWant us to do it for you? Tap "Get these fixed" in the report.`,
      });
    } else if (report) {
      setInject({ n, q: "What should I fix first?", note: "From your website report", a: priorities(report) });
    }
    open("ask");
  }

  function fixReport() {
    setReportAttached(true);
    toast.success("Added to your request", "Your website report is attached. Add your contact details to send it.");
    open("start");
  }

  function fixTool() {
    setToolAttached(true);
    toast.success("Added to your request", "Your check results are attached. Add your contact details to send it.");
    open("start");
  }

  const attachment = [diagnosis, reportAttached && report ? reportSummary(report) : "", toolAttached && toolReport ? toolSummary(toolReport) : ""].filter(Boolean).join("\n\n");

  return (
    <div ref={card} id="desk" className="scroll-mt-16 overflow-clip bg-white max-sm:-mx-5 max-sm:border-y max-sm:border-slate-200 sm:scroll-mt-24 sm:rounded-2xl sm:shadow-sm sm:ring-1 sm:ring-slate-200">
      {/* Phones: the tabs stay pinned under the header while the panel scrolls. */}
      <div role="tablist" aria-label={`${title} options`} className={`sticky top-16 z-20 grid gap-1 border-b border-slate-200 bg-slate-50/95 p-1.5 backdrop-blur sm:static sm:bg-slate-50 ${tabs.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
        {tabs.map((t) => (
          <button
            key={t}
            role="tab"
            id={`tab-${t}`}
            aria-selected={tab === t}
            aria-controls={`panel-${t}`}
            onClick={() => open(t, false)}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-2.5 text-xs font-bold transition sm:flex-row sm:gap-2 sm:px-2 sm:py-3 sm:text-sm ${tab === t ? "bg-white text-brand-700 shadow-sm ring-1 ring-slate-200" : "text-slate-500 hover:bg-white/70 hover:text-slate-800"}`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0"><path d={tabInfo(t).icon} /></svg>
            <span className="sm:hidden">{tabInfo(t).short}</span>
            <span className="hidden sm:inline">{tabInfo(t).label}</span>
          </button>
        ))}
      </div>

      <div className="p-5 sm:p-8">
        <Panel id="start" tab={tab}>
          <Onboarding
            slug={slug}
            title={title}
            fields={guide.fields}
            detailsPrompt={guide.detailsPrompt}
            attachment={attachment}
            clearAttachment={() => { setDiagnosis(""); setReportAttached(false); setToolAttached(false); }}
            question={question}
          />
        </Panel>
        {tool && (
          <Panel id="analyze" tab={tab}>
            <Intro title={TOOL_INFO[tool].name} text={`${TOOL_INFO[tool].blurb} If anything needs work, send the results to our team in one tap.`} />
            <DomainCheck kind={tool} report={toolReport} setReport={(r) => { setToolReport(r); setToolAttached(false); }} onFix={fixTool} attached={toolAttached} />
          </Panel>
        )}
        {withAnalyzer && (
          <Panel id="analyze" tab={tab}>
            <Intro title="Analyze your website" text="Enter your address to see what's holding your site back. Then ask the assistant about any problem, or send the report to us to fix." />
            <WebsiteCheck report={report} setReport={(r) => { setReport(r); setReportAttached(false); }} onAsk={askAbout} onFix={fixReport} attached={reportAttached} />
          </Panel>
        )}
        <Panel id="ask" tab={tab}>
          <Intro title={`Ask about ${title}`} text="Answers are written by our team. If there isn't one for your question, it goes to our team instead of a guess." />
          <Ask
            title={title}
            guide={guide}
            report={report}
            inject={inject}
            startCheck={() => open("check", false)}
            onAskTeam={(q) => { setQuestion(q); open("start"); }}
          />
        </Panel>
        <Panel id="check" tab={tab}>
          <Intro title={guide.diagTitle} text="Answer a few quick questions. You'll get the likely cause, what to try now, and what we'd do." />
          <Check guide={guide} onAttach={(d) => { setDiagnosis(d); toast.success("Added to your request", "The issue check is attached. Add your contact details to send it."); open("start"); }} />
        </Panel>
      </div>
    </div>
  );
}

function Panel({ id, tab, children }: { id: Tab; tab: Tab; children: React.ReactNode }) {
  return (
    <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} hidden={tab !== id}>
      {children}
    </div>
  );
}

function Intro({ title, text }: { title: string; text: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{text}</p>
    </div>
  );
}

/** "What should I fix first?" from a website report: the top problems, failures first. */
function priorities(report: SiteReport) {
  const list = problems(report).slice(0, 3);
  if (!list.length) return `Your page scored ${report.score}/100 and passed every check. Nice work! If the site still isn't bringing in enquiries, our team can review content and design too.`;
  return [
    `Your page scored ${report.score}/100 (${grade(report.score).label}). Start with these:`,
    ...list.map((i, n) => `${n + 1}. ${CHECKS[i.id].title}${i.value ? ` (${i.value})` : ""}: ${CHECKS[i.id].fix}`),
    `Tap any item in the report for more detail, or "Get these fixed" and we'll handle it.`,
  ].join("\n\n");
}

// ───────────────────────── Onboarding form ─────────────────────────

function Onboarding({
  slug, title, fields, detailsPrompt, attachment, clearAttachment, question,
}: {
  slug: string; title: string; fields: Field[]; detailsPrompt: string;
  attachment: string; clearAttachment: () => void; question: string;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<null | { ref?: string }>(null);
  const [pending, start] = useTransition();
  const [details, setDetails] = useState("");
  const form = useRef<HTMLFormElement>(null);

  // A question the assistant couldn't answer is carried into the details box.
  useEffect(() => {
    if (!question) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- copies a hand-off from the assistant
    setDetails((d) => (d.includes(question) ? d : `${d ? `${d}\n` : ""}My question: ${question}`));
  }, [question]);

  function check(data: FormData) {
    const next: Record<string, string> = {};
    for (const f of fields) if (f.type !== "chips" && f.required && !String(data.get(f.name) ?? "").trim()) next[f.name] = f.type === "select" ? "Please choose an option." : "Please fill this in.";
    if (!String(data.get("name") ?? "").trim()) next.name = "Please enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.get("email") ?? "").trim())) next.email = "Please enter a valid email address.";
    return next;
  }

  function showErrors(next: Record<string, string>) {
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const bad = check(data);
    if (Object.keys(bad).length) {
      showErrors(bad);
      return toast.warning("Almost there", "Please fill in the highlighted fields.");
    }
    setErrors({});
    start(async () => {
      const res = await submitOnboarding(data);
      if (res.ok) {
        toast.success("Request sent", `Reference ${res.ref}. We reply within one business day.`);
        return setSent({ ref: res.ref });
      }
      if ("offline" in res) {
        const body = encodeURIComponent([...data.entries()].filter(([k]) => !["service", "website_hp"].includes(k)).map(([k, v]) => `${k}: ${v}`).join("\n"));
        window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Onboarding: ${title}`)}&body=${body}`;
        return setSent({});
      }
      showErrors(res.fields ?? {});
      toast.error("Couldn't send yet", res.error);
    });
  }

  if (sent) {
    return (
      <div className="py-6 text-center sm:py-10">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green-100 text-2xl text-green-600">✓</div>
        <h2 className="mt-5 text-2xl font-extrabold tracking-tight">You&apos;re on your way</h2>
        {sent.ref ? (
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Your request number is <CopyRef value={sent.ref} className="mx-1" />. Our {title} team will review your request
            and reply within one business day to book a short kickoff call. Once you approve the quote, you can pay by PayPal or any card.
          </p>
        ) : (
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">Your email app should have opened with your request. Press send there and we&apos;ll reply within one business day.</p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold">
          {sent.ref && <Link href={`/track?ref=${encodeURIComponent(sent.ref)}`} className="text-brand-700 hover:underline">Track this request →</Link>}
          <Link href="/#services" className="text-brand-700 hover:underline">Back to all services</Link>
        </div>
      </div>
    );
  }

  return (
    <form ref={form} onSubmit={onSubmit} noValidate>
      <Intro title={`Get started with ${title}`} text="Takes about 2 minutes. We reply within one business day, then book a short call to plan the work." />
      <input type="hidden" name="service" value={slug} />
      <input type="text" name="website_hp" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <input type="hidden" name="diagnosis" value={attachment} />

      {/* Wide screens: project questions on the left, details and contact on the right. */}
      <div className="grid gap-x-10 gap-y-5 lg:grid-cols-2">
        <div className="grid content-start gap-5 sm:grid-cols-2">
          <SectionLabel n={1}>Your project</SectionLabel>
          {fields.map((f, i) => (
            <div key={f.name} className={fullRow(fields, i) ? "sm:col-span-2" : ""}>
              <FieldInput field={f} error={errors[f.name]} />
            </div>
          ))}
        </div>

        <div className="grid content-start gap-5 max-sm:border-t max-sm:border-slate-100 max-sm:pt-6 sm:grid-cols-2 lg:border-l lg:border-slate-100 lg:pl-10">
          <SectionLabel n={2}>Your details</SectionLabel>
          {attachment && (
            <div className="rounded-xl border border-brand-100 bg-brand-50 p-4 sm:col-span-2">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-bold text-brand-800">Attached to your request</p>
                <button type="button" onClick={clearAttachment} className="text-xs font-semibold text-slate-500 hover:text-red-600">Remove</button>
              </div>
              <p className="mt-2 max-h-32 overflow-y-auto whitespace-pre-line text-xs leading-relaxed text-slate-600">{attachment}</p>
            </div>
          )}

          <Text name="name" label="Name" auto="name" placeholder="Jane Smith" error={errors.name} />
          <Text name="email" label="Work email" type="email" auto="email" placeholder="jane@company.com" error={errors.email} />
          <Text name="company" label="Company" auto="organization" optional />
          <Text name="phone" label="Phone" type="tel" auto="tel" optional />

          <div className="sm:col-span-2">
            <label htmlFor="details" className="mb-1.5 block text-sm font-medium">Tell us more <span className="font-normal text-slate-400">(optional)</span></label>
            <textarea id="details" name="details" rows={3} value={details} onChange={(e) => setDetails(e.target.value)} placeholder={detailsPrompt} className={input} />
          </div>

          <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <p className="text-xs text-slate-500">We only use these details to reply about this request. You get a quote before any work starts.</p>
              <AcceptsPayPal text="Approved quotes can be paid by PayPal or any major card" />
            </div>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-700 px-7 py-3.5 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-brand-800 focus:outline-none focus:ring-4 focus:ring-brand-100 disabled:opacity-60"
            >
              <I name="send" />{pending ? "Sending…" : "Send request"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

/**
 * Which project fields take a whole row. Chips always do; a select or text box does too
 * when it would otherwise sit alone in its row, so both columns stay even.
 */
function fullRow(fields: Field[], index: number) {
  let col = 0;
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    const next = fields[i + 1];
    const full = f.type === "chips" || (col === 0 && (!next || next.type === "chips"));
    if (i === index) return full;
    col = full ? 0 : (col + 1) % 2;
  }
  return false;
}

/** Section heading in the form; on phones it gets a step number so the long form reads as two steps. */
function SectionLabel({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-brand-600 sm:col-span-2">
      <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-700 text-[11px] tracking-normal text-white sm:hidden">{n}</span>
      {children}
    </p>
  );
}

function Text({ name, label, type = "text", auto, placeholder, optional, error }: { name: string; label: string; type?: string; auto?: string; placeholder?: string; optional?: boolean; error?: string }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium">
        {label} {optional && <span className="font-normal text-slate-400">(optional)</span>}
      </label>
      <input id={name} name={name} type={type} autoComplete={auto} placeholder={placeholder} className={input} aria-invalid={!!error} />
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function FieldInput({ field, error }: { field: Field; error?: string }) {
  if (field.type === "chips") {
    return (
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium">
          {field.label} {field.hint && <span className="font-normal text-slate-400">({field.hint.toLowerCase()})</span>}
        </legend>
        <div className="flex flex-wrap gap-2">
          {field.options.map((o) => (
            <label key={o} className="cursor-pointer">
              <input type="checkbox" name={field.name} value={o} className="peer sr-only" />
              <span className="inline-flex items-center rounded-full border border-slate-200 px-3.5 py-2 text-sm text-slate-700 transition peer-checked:border-brand-700 peer-checked:bg-brand-700 peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-brand-100 hover:border-brand-600">
                {o}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  }
  const id = `f-${field.name}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {field.label} {!field.required && <span className="font-normal text-slate-400">(optional)</span>}
      </label>
      {field.type === "select" ? (
        <select id={id} name={field.name} defaultValue="" className={input} aria-invalid={!!error}>
          <option value="" disabled={field.required}>Choose…</option>
          {field.options.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : (
        <input id={id} name={field.name} placeholder={field.placeholder} className={input} aria-invalid={!!error} />
      )}
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}


// ───────────────────────── Service assistant ─────────────────────────

type Msg = { from: "user" | "bot"; text: string; note?: string; link?: { href: string; label: string }; offerCheck?: boolean; askTeam?: string };

const ABOUT_REPORT = /\b(fix first|priorit\w*|most important|my (report|results?|score)|the (report|results?|score)|what (does|did) (it|the check) find)\b/i;

function Ask({
  title, guide, report, inject, startCheck, onAskTeam,
}: {
  title: string; guide: Guide; report: SiteReport | null; inject: Inject | null;
  startCheck: () => void; onAskTeam: (q: string) => void;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: "bot", text: `Hi! Ask me anything about our ${title} service, or tap a question below.` },
  ]);
  const [text, setText] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const asked = new Set(msgs.filter((m) => m.from === "user").map((m) => m.text));
  const base = report ? [{ q: "What should I fix first?" } as QA, ...guide.qa] : guide.qa;
  const chips = base.filter((q) => !asked.has(q.q)).slice(0, 4);

  // Wide screens: the chat scrolls inside its own box. Phones: the chat is part of the
  // page (no box-in-a-box scrolling), so bring the newest message into view instead.
  useEffect(() => {
    if (window.matchMedia("(min-width: 640px)").matches) log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
    else if (msgs.length > 1) log.current?.lastElementChild?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [msgs]);

  // Questions sent from the website report ("Ask the assistant about this").
  useEffect(() => {
    if (!inject) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- adds a hand-off from the report
    setMsgs((all) => [...all, { from: "user", text: inject.q }, { from: "bot", text: inject.a, note: inject.note }]);
  }, [inject]);

  function ask(q: string) {
    const clean = q.trim().slice(0, 300);
    if (!clean) return;
    let reply: Msg;
    const m = matchQuestion(guide, clean);
    if (report && (clean === "What should I fix first?" || (ABOUT_REPORT.test(clean) && !looksLikeProblem(clean) && m.kind !== "answer"))) {
      reply = { from: "bot", text: priorities(report), note: "From your website report" };
    } else if (m.kind === "answer") {
      const id = (Object.keys(CHECKS) as CheckId[]).find((k) => CHECKS[k].keywords === m.qa.keywords);
      const item = id && report?.items.find((i) => i.id === id);
      const mine = item ? `\n\nOn your site: ${item.status === "pass" ? "this check passed" : item.value ?? (item.status === "fail" ? "needs fixing" : "could be improved")}.` : "";
      reply = { from: "bot", text: m.qa.a + mine, note: `Answer to: ${m.qa.q}` };
    } else if (m.kind === "other") {
      reply = { from: "bot", text: `That sounds like a question about another of our services. I only answer questions about ${title} here, so I don't give you a wrong answer.`, link: { href: `/services/${m.guide.slugs[0]}#ask`, label: "Open that service" } };
    } else {
      const problem = looksLikeProblem(clean);
      reply = {
        from: "bot",
        text: problem
          ? "I don't have a written answer for that, and I'd rather not guess. The issue check can narrow the problem down in a few taps, or I can send your question to our team."
          : "I don't have a written answer for that, and I'd rather not guess. I can add your question to your request so our team answers it directly.",
        offerCheck: problem,
        askTeam: clean,
      };
    }
    setMsgs((all) => [...all, { from: "user", text: clean }, reply]);
    setText("");
  }

  return (
    <div className="overflow-clip rounded-xl ring-1 ring-slate-200">
      <div ref={log} className="min-h-56 space-y-3 bg-slate-50 p-4 sm:h-96 sm:overflow-y-auto sm:overscroll-contain" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`scroll-mb-36 ${m.from === "user" ? "flex justify-end" : ""}`}>
            <div className={`max-w-[90%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${m.from === "user" ? "rounded-br-sm bg-brand-700 text-white" : "rounded-bl-sm bg-white text-slate-700 ring-1 ring-slate-200"}`}>
              {m.note && <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-brand-600">{m.note}</p>}
              <p className="whitespace-pre-line">{m.text}</p>
              {(m.link || m.offerCheck || m.askTeam) && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {m.link && <Link href={m.link.href} className="rounded-md bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100">{m.link.label} →</Link>}
                  {m.offerCheck && <button onClick={startCheck} className="rounded-md bg-gold-500 px-3 py-1.5 text-xs font-bold text-brand-900 hover:bg-gold-400">Run the issue check</button>}
                  {m.askTeam && <button onClick={() => onAskTeam(m.askTeam!)} className="rounded-md bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100">Ask our team</button>}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-white px-4 py-3 sm:flex-nowrap sm:overflow-x-auto sm:[scrollbar-width:none]">
          {chips.map((c) => (
            <button key={c.q} onClick={() => ask(c.q)} className="shrink-0 rounded-full border border-brand-100 bg-brand-50 px-3 py-2 text-left text-xs font-semibold text-brand-700 hover:bg-brand-100 sm:py-1.5">
              {c.q}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="sticky bottom-0 z-10 flex gap-2 border-t border-slate-100 bg-white p-3 max-sm:pb-[calc(env(safe-area-inset-bottom)+0.75rem)] max-sm:shadow-[0_-6px_16px_-8px_rgba(15,23,42,0.15)] sm:static">
        <label htmlFor="assistant-q" className="sr-only">Your question</label>
        <input
          id="assistant-q"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          placeholder={`Ask about ${title}…`}
          className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-base outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-100 sm:text-sm"
        />
        <button type="submit" aria-label="Send" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-brand-700 text-white hover:bg-brand-800 disabled:opacity-50" disabled={!text.trim()}>
          <I name="send" />
        </button>
      </form>
    </div>
  );
}

function Check({ guide, onAttach }: { guide: ReturnType<typeof guideFor>; onAttach: (d: string) => void }) {
  const [path, setPath] = useState<{ stepId: string; answer: string }[]>([]);
  const [stepId, setStepId] = useState(guide.diagStart);
  const [resultId, setResultId] = useState<string | null>(null);
  const step = guide.steps[stepId];
  const result = resultId ? guide.results[resultId] : null;

  function pick(label: string, next?: string, res?: string) {
    setPath((p) => [...p, { stepId, answer: label }]);
    if (res) setResultId(res);
    else if (next) setStepId(next);
  }
  function back() {
    const prev = path[path.length - 1];
    if (!prev) return;
    setPath((p) => p.slice(0, -1));
    setResultId(null);
    setStepId(prev.stepId);
  }
  function restart() { setPath([]); setResultId(null); setStepId(guide.diagStart); }

  const summary = () =>
    [...path.map((p) => `${guide.steps[p.stepId].q} ${p.answer}`), result && `Result: ${result.title}`].filter(Boolean).join("\n");

  return (
    <div>
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{result ? "Result" : `Question ${path.length + 1}`}</span>
        {path.length > 0 && (
          <span className="flex gap-3">
            <button onClick={back} className="font-semibold text-brand-700 hover:underline">← Back</button>
            <button onClick={restart} className="font-semibold text-slate-500 hover:underline">Start over</button>
          </span>
        )}
      </div>

      {!result && step && (
        <>
          <p className="mt-3 text-base font-bold text-slate-900">{step.q}</p>
          {step.help && <p className="mt-1 text-sm text-slate-500">{step.help}</p>}
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {step.options.map((o) => (
              <button
                key={o.label}
                onClick={() => pick(o.label, o.next, o.result)}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-brand-600 hover:bg-brand-50"
              >
                {o.label} <span className="text-brand-600" aria-hidden>→</span>
              </button>
            ))}
          </div>
        </>
      )}

      {result && (
        <div aria-live="polite" className="grid gap-x-10 lg:grid-cols-2">
          <div>
          <span className={`mt-3 inline-block rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${LEVEL[result.level].cls}`}>{LEVEL[result.level].label}</span>
          <p className="mt-2 text-base font-bold text-slate-900">{result.title}</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{result.finding}</p>
          {result.tryNow.length > 0 && (
            <>
              <p className="mt-4 text-xs font-bold uppercase tracking-wide text-slate-500">Try this now</p>
              <ul className="mt-2 space-y-2">
                {result.tryNow.map((t) => (
                  <li key={t} className="flex gap-2.5 text-sm text-slate-700">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" aria-hidden />{t}
                  </li>
                ))}
              </ul>
            </>
          )}
          </div>
          <div className="lg:pt-3">
          <p className="mt-4 rounded-lg bg-brand-50 p-3 text-sm text-brand-800"><span className="font-bold">What we&apos;ll do: </span>{result.weDo}</p>
          <p className="mt-3 text-xs text-slate-400">This is a first check from your answers. An engineer confirms the cause before any work is done.</p>
          <div className="mt-4 grid gap-2">
            <button onClick={() => onAttach(summary())} className="rounded-md bg-brand-700 px-4 py-3 text-sm font-bold text-white hover:bg-brand-800">
              Add this to my request
            </button>
            {result.level === "urgent" && (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/help-desk" className="rounded-md bg-gold-500 px-3 py-2.5 text-center text-xs font-bold text-brand-900 hover:bg-gold-400">Open urgent ticket</Link>
                <Link href="/book" className="rounded-md border border-slate-200 px-3 py-2.5 text-center text-xs font-bold text-slate-700 hover:bg-slate-50">Book remote support</Link>
              </div>
            )}
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
