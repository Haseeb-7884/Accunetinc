"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { trackRequest, type Tracked } from "../actions/track";
import { getPlan } from "../components/remoteSupportConfig";
import PayChoice from "../components/PayChoice";
import CopyRef from "../components/CopyRef";
import I from "../components/ui/I";
import { dateTime, money } from "../lib/format";
import { STATUS_INFO, STEPS, type Status } from "../lib/tracking";
import { inputClass } from "../components/ui/form";

const SAVED = "accunet-track";

const TONE = {
  blue: "bg-sky-100 text-sky-700",
  green: "bg-green-100 text-green-700",
  gold: "bg-gold-500/20 text-gold-700",
  purple: "bg-purple-100 text-purple-700",
  slate: "bg-slate-200 text-slate-700",
  red: "bg-red-100 text-red-700",
} as const;

const TYPE = { booking: "Support booking", ticket: "Help desk ticket", contact: "Message" } as const;

export default function TrackView() {
  const [ref, setRef] = useState("");
  const [item, setItem] = useState<Tracked | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function lookup(r: string) {
    setError("");
    start(async () => {
      const res = await trackRequest(r);
      if (res.ok) {
        setItem(res.item);
        // On phones the result sits under the form: bring it into view.
        requestAnimationFrame(() => {
          const el = document.getElementById("track-result");
          if (el && el.getBoundingClientRect().top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: "smooth", block: "start" });
        });
        try { localStorage.setItem(SAVED, res.item.ref); } catch {}
      } else { setItem(null); setError(res.error); }
    });
  }

  // Prefill from the link (?ref=) or from the last lookup on this device.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    let saved = "";
    try { saved = localStorage.getItem(SAVED) ?? ""; } catch {}
    if (saved.startsWith("{")) saved = ""; // older saved format
    const r = (q.get("ref") ?? saved).toUpperCase();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the link and saved lookup once after hydration
    setRef(r);
    if (r) lookup(r);
  }, []);

  function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    lookup(ref);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <form onSubmit={onSubmit} className="rounded-2xl bg-white p-5 shadow-xl shadow-brand-950/5 ring-1 ring-slate-200 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <label htmlFor="t-ref" className="mb-1.5 block text-sm font-medium">Booking Number</label>
            <input id="t-ref" value={ref} onChange={(e) => setRef(e.target.value.toUpperCase())} placeholder="e.g. BKG-261218-AB12C" autoCapitalize="characters" spellCheck={false} required className={`${inputClass} font-mono`} />
          </div>
          <button type="submit" disabled={pending || !ref.trim()} className="inline-flex h-[46px] items-center justify-center gap-2 rounded-lg bg-brand-700 px-6 text-sm font-bold text-white transition hover:bg-brand-800 disabled:opacity-60">
            {pending ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />Checking…</> : <><I name="search" />Track</>}
          </button>
        </div>
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}
        {!item && !error && (
          <p className="mt-4 text-xs text-slate-500">
            Your booking number is on your confirmation screen and in our email. Ticket and request numbers work too. Lost it?{" "}
            <Link href="/#contact" className="font-semibold text-brand-700 hover:underline">Contact us</Link>.
          </p>
        )}
      </form>

      <div id="track-result" className="min-w-0 scroll-mt-24">
        {item && <Result item={item} onChange={setItem} />}
      </div>
    </div>
  );
}

function Result({ item, onChange }: { item: Tracked; onChange: (t: Tracked) => void }) {
  const info = STATUS_INFO[item.status];
  const latestNote = [...item.timeline].reverse().find((t) => t.note && t.by === "team");
  const plan = item.plan ? getPlan(item.plan) : undefined;
  const stopped = item.status === "cancelled" || item.status === "closed";

  return (
    <div className="space-y-5">
      {/* Status */}
      <section className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">{TYPE[item.type]} <CopyRef value={item.ref} className="normal-case tracking-normal" /></p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">{item.subject}</h2>
            <p className="mt-1 text-xs text-slate-500">Sent {dateTime(item.createdAt)} · Last update {dateTime(item.updatedAt)}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${TONE[info.tone]}`}>{info.customer}</span>
        </div>

        {!stopped && <Stepper status={item.status} />}
        <p className="mt-5 text-sm text-slate-600">{info.text}</p>

        {latestNote && (
          <div className="mt-4 rounded-xl bg-brand-50 p-4 ring-1 ring-brand-100">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Latest note from our team</p>
            <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-800">{latestNote.note}</p>
            <p className="mt-1.5 text-xs text-slate-500">{dateTime(latestNote.at)}</p>
          </div>
        )}
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Profile */}
        <section className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
          <h3 className="flex items-center gap-2 text-sm font-bold"><I name="user" /> Your details</h3>
          <dl className="mt-4 grid grid-cols-[80px_1fr] gap-x-3 gap-y-2.5 text-sm">
            <dt className="text-slate-500">Name</dt><dd className="font-semibold">{item.name}</dd>
            <dt className="text-slate-500">Email</dt><dd className="break-all font-semibold">{item.email}</dd>
            <dt className="text-slate-500">Phone</dt><dd className="font-semibold">{item.phone ?? <span className="font-normal text-slate-400">Not given</span>}</dd>
            {item.company && (<><dt className="text-slate-500">Company</dt><dd className="font-semibold">{item.company}</dd></>)}
          </dl>
          <p className="mt-4 text-xs text-slate-500">Details are partly hidden to protect your privacy. Need to change something? Reply to our email or <Link href="/#contact" className="font-semibold text-brand-700 hover:underline">contact us</Link>.</p>
        </section>

        {/* Order */}
        {item.type === "booking" ? (
          <section className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
            <h3 className="flex items-center gap-2 text-sm font-bold"><I name="calendar" /> Your booking</h3>
            <dl className="mt-4 grid grid-cols-[80px_1fr] gap-x-3 gap-y-2.5 text-sm">
              <dt className="text-slate-500">Plan</dt><dd className="font-semibold">{plan?.name ?? item.subject}</dd>
              <dt className="text-slate-500">When</dt><dd className="font-semibold">{item.preferredTime ?? "To be confirmed"}</dd>
              <dt className="text-slate-500">Price</dt><dd className="font-semibold">{money(item.amount)} {plan ? <span className="font-normal text-slate-500">{plan.unit}</span> : null}</dd>
              <dt className="text-slate-500">Payment</dt>
              <dd>
                {item.paymentStatus === "paid" ? (
                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">Paid · Priority</span>
                ) : item.paymentStatus === "refunded" ? (
                  <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-700">Refunded</span>
                ) : (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                    Not paid{item.payChoice === "now" ? " · Paying now" : item.payChoice === "later" ? " · Paying later" : ""}
                  </span>
                )}
              </dd>
            </dl>
          </section>
        ) : (
          <History item={item} />
        )}
      </div>

      {item.type === "booking" && item.paymentStatus === "unpaid" && !stopped && (
        <section className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
          <PayChoice
            refCode={item.ref}
            item={{ name: plan?.name ?? item.subject, amount: item.amount ?? 0, monthly: item.plan === "care" }}
            initial={item.payChoice}
            onSaved={onChange}
          />
        </section>
      )}

      {item.type === "booking" && <History item={item} />}
    </div>
  );
}

/** Received → Approved → In progress → Completed, with "Waiting on you" shown on the current step. */
function Stepper({ status }: { status: Status }) {
  const at = status === "waiting" ? STEPS.indexOf("in_progress") : Math.max(0, STEPS.indexOf(status));
  return (
    <ol className="mt-6 grid grid-cols-4 gap-1.5">
      {STEPS.map((s, i) => {
        const done = i < at || (i === at && status === "resolved");
        const current = i === at && status !== "resolved";
        return (
          <li key={s} className="min-w-0">
            <span className={`block h-1.5 rounded-full ${done ? "bg-green-500" : current ? (status === "waiting" ? "bg-purple-500" : "bg-brand-600") : "bg-slate-200"}`} />
            <span className={`mt-2 flex items-center gap-1 text-[11px] font-semibold sm:text-xs ${done ? "text-green-700" : current ? "text-slate-900" : "text-slate-400"}`}>
              {done && <I name="check" size={12} />}
              <span className="truncate">{current && status === "waiting" ? "Waiting on you" : STATUS_INFO[s].customer}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function History({ item }: { item: Tracked }) {
  const list = [...item.timeline].reverse();
  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
      <h3 className="flex items-center gap-2 text-sm font-bold"><I name="clock" /> History</h3>
      <ol className="mt-4 space-y-4 border-l-2 border-slate-100 pl-4">
        {list.map((t, i) => (
          <li key={i} className="relative text-sm">
            <span className={`absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full ring-4 ring-white ${i === 0 ? "bg-brand-600" : "bg-slate-300"}`} aria-hidden />
            <p className="font-semibold">{STATUS_INFO[t.status].customer}</p>
            {t.note && <p className="mt-0.5 whitespace-pre-wrap text-slate-600">{t.note}</p>}
            <p className="mt-0.5 text-xs text-slate-400">{dateTime(t.at)}{t.by === "team" ? " · Accunet team" : t.by === "customer" ? " · You" : ""}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
