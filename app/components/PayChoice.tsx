"use client";

import { useState, useTransition } from "react";
import { setPayChoice, type Tracked } from "../actions/track";
import { PAY_OPTIONS, type PayChoice as Choice } from "../lib/tracking";
import PayPalButton from "./paypal/PayPalButton";
import I from "./ui/I";

/**
 * After booking: pay now for priority, or pay later with conditions. The customer decides;
 * the choice is saved on the booking so the team sees it in the admin inbox.
 */
export default function PayChoice({
  refCode, item, initial = null, onSaved,
}: {
  refCode: string;
  item: { name: string; amount: number; monthly?: boolean };
  initial?: Choice | null;
  onSaved?: (t: Tracked) => void;
}) {
  const [choice, setChoice] = useState<Choice | null>(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function pick(c: Choice) {
    const before = choice;
    setChoice(c);
    setError("");
    start(async () => {
      const res = await setPayChoice(refCode, c);
      if (!res.ok) { setChoice(before); setError(res.error); }
      else onSaved?.(res.item);
    });
  }

  return (
    <div className="text-left">
      <p className="text-sm font-bold text-slate-900">How would you like to pay?</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment option">
        {(Object.keys(PAY_OPTIONS) as Choice[]).map((k) => {
          const o = PAY_OPTIONS[k];
          const on = choice === k;
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={pending}
              onClick={() => pick(k)}
              className={`relative flex flex-col rounded-2xl border-2 p-4 text-left transition disabled:cursor-wait ${
                on ? (k === "now" ? "border-green-600 bg-green-50/60" : "border-brand-700 bg-brand-50/60") : "border-slate-200 bg-white hover:border-brand-600/40"
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900">{o.title}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${k === "now" ? "bg-green-600 text-white" : "bg-slate-200 text-slate-600"}`}>{o.tag}</span>
              </span>
              <ul className="mt-3 space-y-1.5 text-[13px] leading-snug">
                {o.gets.map((g) => (
                  <li key={g} className="flex gap-2 text-slate-700"><span className="mt-0.5 shrink-0 text-green-600"><I name="check" size={14} /></span>{g}</li>
                ))}
                {o.terms.map((t) => (
                  <li key={t} className="flex gap-2 text-slate-500"><span className="mt-0.5 shrink-0 text-amber-500"><I name="clock" size={14} /></span>{t}</li>
                ))}
              </ul>
              <span className={`mt-4 inline-flex items-center gap-1.5 text-xs font-bold ${on ? "text-green-700" : "text-brand-700"}`}>
                {on ? <><I name="check" size={14} /> Selected</> : `Choose ${o.title.toLowerCase()}`}
              </span>
            </button>
          );
        })}
      </div>

      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {choice === "now" && (
        <div className="mt-4 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
          <PayPalButton item={{ ...item, ref: refCode }} />
          <p className="mt-2 text-center text-xs text-slate-500">Pay with PayPal or any card. Your booking becomes priority as soon as payment is received.</p>
        </div>
      )}
      {choice === "later" && (
        <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600 ring-1 ring-slate-200">
          No problem. We&apos;ll email you once your time is confirmed, with a payment link. You can switch to <b>Pay now</b> any time from the tracking page
          to get priority.
        </p>
      )}
    </div>
  );
}
