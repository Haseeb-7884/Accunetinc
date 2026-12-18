"use client";

import Link from "next/link";
import CopyRef from "../components/CopyRef";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { toast } from "../components/ui/toast";
import { submitTicket } from "../actions/forms";
import { EMAIL } from "../lib/site";
import { formatSystemInfo, getSystemInfo } from "../lib/systemInfo";
import I from "../components/ui/I";

const CATEGORIES = [
  "Computer or software problem",
  "Email & Google Workspace",
  "Network & internet",
  "Website",
  "Cloud & servers",
  "Remote support session",
  "Other",
];

const PRIORITIES = [
  { value: "Low", hint: "Question or small request" },
  { value: "Normal", hint: "Something isn't working right" },
  { value: "High", hint: "Work is slowed down" },
  { value: "Urgent", hint: "Work has stopped" },
];

type Ticket = { ref: string; subject: string; priority: string; date: string; viaEmail?: boolean };
type Errors = Partial<Record<"name" | "email" | "subject" | "description", string>>;

const STORAGE_KEY = "accunet-tickets";

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-base text-ink placeholder:text-slate-400 outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-100 sm:text-sm";

function makeRef() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `ACC-${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

export default function HelpDeskForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [priority, setPriority] = useState("Normal");
  const [attachSystem, setAttachSystem] = useState(false);
  const [sent, setSent] = useState<Ticket | null>(null);
  const [history, setHistory] = useState<Ticket[]>([]);
  const [serverError, setServerError] = useState("");
  const [pending, startTransition] = useTransition();

  // Reads browser-only state (URL, localStorage) once after hydration.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    // Arriving from the System Check tool ticks "attach my system details" for you.
    if (new URLSearchParams(window.location.search).has("system")) setAttachSystem(true);
    try {
      setHistory(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"));
    } catch {
      /* ignore broken storage */
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const name = get("name");
    const email = get("email");
    const company = get("company");
    const category = get("category");
    const subject = get("subject");
    const description = get("description");

    const next: Errors = {};
    if (!name) next.name = "Please enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "Please enter a valid email address.";
    if (!subject) next.subject = "Please add a short summary.";
    if (description.length < 10) next.description = "Please describe the problem in a few words.";
    setErrors(next);
    setServerError("");
    if (Object.keys(next).length) return toast.warning("Please check the form", "A few fields need your attention.");

    const systemText = attachSystem ? formatSystemInfo(getSystemInfo()) : "";
    if (systemText) f.set("system_info", systemText);
    f.set("priority", priority);

    const remember = (ticket: Ticket) => {
      const updated = [ticket, ...history].slice(0, 10);
      setHistory(updated);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setSent(ticket);
    };

    startTransition(async () => {
      const res = await submitTicket(f);
      if (res.ok) {
        toast.success("Ticket created", `Reference ${res.ref}. A technician will be in touch soon.`);
        return remember({ ref: res.ref, subject, priority, date: new Date().toLocaleDateString() });
      }
      if (!("offline" in res)) {
        setErrors(res.fields ?? {});
        toast.error("Couldn't create the ticket", res.error);
        return setServerError(res.error);
      }
      emailFallback();
    });

    // Database not connected yet: the ticket is sent from the visitor's email app.
    function emailFallback() {
    const ref = makeRef();
    const body = [
      `Ticket: ${ref}`,
      `Priority: ${priority}`,
      `Category: ${category}`,
      "",
      description,
      "",
      `Name: ${name}`,
      `Email: ${email}`,
      company && `Company: ${company}`,
      systemText && `\n--- System details ---\n${systemText}`,
    ]
      .filter(Boolean)
      .join("\n");

    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`[${ref}] [${priority}] ${subject}`)}&body=${encodeURIComponent(body)}`;
    remember({ ref, subject, priority, date: new Date().toLocaleDateString(), viaEmail: true });
    }
  }

  if (sent) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center shadow-xl shadow-brand-950/10 ring-1 ring-slate-200 sm:p-10">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green-100 text-2xl text-green-600">✓</div>
        <h2 className="mt-5 text-xl font-bold">{sent.viaEmail ? "Your ticket is ready to send" : "Ticket received"}</h2>
        <p className="mt-2 text-sm text-slate-600">Your reference number is</p>
        <p className="mt-2"><CopyRef value={sent.ref} className="text-lg" /></p>
        {!sent.viaEmail && (
          <Link href={`/track?ref=${encodeURIComponent(sent.ref)}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
            Track this ticket →
          </Link>
        )}
        <p className="mx-auto mt-4 max-w-md text-sm text-slate-600">
          {sent.viaEmail
            ? "Your email app should have opened with the ticket filled in. Press send there to submit it. Keep the reference number to follow up. We reply within one business day."
            : "Our team has your ticket. Keep the reference number to follow up. We reply within one business day."}
        </p>
        <button onClick={() => setSent(null)} className="inline-flex items-center justify-center gap-1.5 mt-6 text-sm font-semibold text-brand-700 hover:underline"><I name="plus" />
          Open another ticket
        </button>
      </div>
    );
  }

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="rounded-2xl bg-white p-6 shadow-xl shadow-brand-950/10 ring-1 ring-slate-200 sm:p-10">
        <h2 className="text-xl font-bold sm:text-2xl">Open a support ticket</h2>
        <p className="mt-1 text-sm text-slate-500">Fields marked * are required.</p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="hd-name" className="mb-1.5 block text-sm font-medium">Name *</label>
            <input id="hd-name" name="name" autoComplete="name" className={inputClass} />
            {errors.name && <p className="mt-1.5 text-xs text-red-600">{errors.name}</p>}
          </div>
          <div>
            <label htmlFor="hd-email" className="mb-1.5 block text-sm font-medium">Email *</label>
            <input id="hd-email" name="email" type="email" autoComplete="email" className={inputClass} />
            {errors.email && <p className="mt-1.5 text-xs text-red-600">{errors.email}</p>}
          </div>
          <div>
            <label htmlFor="hd-company" className="mb-1.5 block text-sm font-medium">Company</label>
            <input id="hd-company" name="company" autoComplete="organization" className={inputClass} />
          </div>
          <div>
            <label htmlFor="hd-category" className="mb-1.5 block text-sm font-medium">Category</label>
            <select id="hd-category" name="category" className={inputClass} defaultValue={CATEGORIES[0]}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>

          <fieldset className="min-w-0 sm:col-span-2">
            <legend className="mb-2 text-sm font-medium">Priority</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PRIORITIES.map((p) => (
                <label
                  key={p.value}
                  className={`cursor-pointer rounded-lg border p-3 text-left transition ${
                    priority === p.value ? "border-brand-700 bg-brand-50 ring-2 ring-brand-100" : "border-slate-200 hover:border-brand-600/40"
                  }`}
                >
                  <input type="radio" name="priority" value={p.value} checked={priority === p.value} onChange={() => setPriority(p.value)} className="sr-only" />
                  <span className="block text-sm font-bold">{p.value}</span>
                  <span className="block text-xs text-slate-500">{p.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="sm:col-span-2">
            <label htmlFor="hd-subject" className="mb-1.5 block text-sm font-medium">Summary *</label>
            <input id="hd-subject" name="subject" maxLength={120} placeholder="e.g. Outlook won't open after update" className={inputClass} />
            {errors.subject && <p className="mt-1.5 text-xs text-red-600">{errors.subject}</p>}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="hd-description" className="mb-1.5 block text-sm font-medium">What&apos;s happening? *</label>
            <textarea
              id="hd-description"
              name="description"
              rows={5}
              placeholder="What were you doing, what did you expect, and what happened instead? Include any error messages."
              className={inputClass}
            />
            {errors.description && <p className="mt-1.5 text-xs text-red-600">{errors.description}</p>}
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg bg-brand-50 p-4 sm:col-span-2">
            <input type="checkbox" checked={attachSystem} onChange={(e) => setAttachSystem(e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand-700" />
            <span className="text-sm">
              <span className="font-semibold">Attach my system details</span>
              <span className="block text-slate-500">Adds your operating system, browser, screen and connection type so we can help faster. No personal files are read.</span>
            </span>
          </label>
        </div>

        <input type="text" name="website_hp" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        {serverError && <p role="alert" className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{serverError}</p>}
        <button type="submit" disabled={pending} className="inline-flex items-center justify-center gap-1.5 mt-8 disabled:opacity-60 w-full rounded-md bg-brand-700 px-6 py-4 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-brand-800"><I name="send" />
          {pending ? "Submitting…" : "Submit ticket"}
        </button>
      </form>

      {history.length > 0 && (
        <div className="mt-8 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Tickets opened on this device</h3>
          <ul className="mt-4 divide-y divide-slate-100">
            {history.map((t) => (
              <li key={t.ref} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span>
                  <span className="font-mono font-bold text-brand-700">{t.ref}</span>
                  <span className="ml-3 text-ink/80">{t.subject}</span>
                </span>
                <span className="text-xs text-slate-500">{t.priority} · {t.date}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
