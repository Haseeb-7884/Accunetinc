"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { toast } from "../components/ui/toast";
import Link from "next/link";
import { submitBooking } from "../actions/forms";
import { PLANS } from "../components/remoteSupportConfig";
import { EMAIL } from "../lib/site";
import { Field, FormAlert, Honeypot, SuccessCard, inputClass } from "../components/ui/form";
import I from "../components/ui/I";

export default function BookingForm() {
  const [planId, setPlanId] = useState("single");
  const [qty, setQty] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState<null | { ref?: string }>(null);
  const [pending, startTransition] = useTransition();
  const plan = PLANS.find((p) => p.id === planId) ?? PLANS[0];
  const total = plan.amount * qty;

  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("plan");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the plan from the link once after hydration
    if (p && PLANS.some((x) => x.id === p)) setPlanId(p);
  }, []);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    f.set("plan", planId);
    f.set("quantity", String(qty));
    f.set("timezone", Intl.DateTimeFormat().resolvedOptions().timeZone);
    setServerError("");
    startTransition(async () => {
      const res = await submitBooking(f);
      if (res.ok) {
        toast.success("Booking received", `Reference ${res.ref}. We'll confirm your time by email.`);
        return setDone({ ref: res.ref });
      }
      if ("offline" in res) {
        const body = `Plan: ${plan.name} x ${qty} ($${total})\n\n${f.get("issue")}\n\nPreferred time: ${f.get("preferred_time")}\n${f.get("name")}\n${f.get("email")}\n${f.get("phone")}`;
        window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Booking: ${plan.name}`)}&body=${encodeURIComponent(body)}`;
        toast.info("Opening your email app", "Send the email to complete your booking.");
        return setDone({});
      }
      setErrors(res.fields ?? {});
      setServerError(res.error);
      toast.error("Couldn't send yet", res.error);
    });
  }

  if (done) {
    return (
      <SuccessCard
        title={done.ref ? "Booking received" : "Your booking email is ready"}
        action={<Link href="/#remote-support" className="text-sm font-semibold text-brand-700 hover:underline">Back to remote support</Link>}
      >
        {done.ref ? (
          <p>
            Your booking reference is <span className="font-mono font-bold text-brand-700">{done.ref}</span>. We&apos;ll email you within one business day
            to confirm the time and send a secure payment link.
          </p>
        ) : (
          <p>Your email app should have opened with the booking details. Press send there and we&apos;ll confirm the time and payment.</p>
        )}
      </SuccessCard>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="space-y-8 rounded-2xl bg-white p-6 ring-1 ring-slate-200 sm:p-8">
        <fieldset>
          <legend className="text-lg font-bold">1. Choose your plan</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {PLANS.map((p) => (
              <label
                key={p.id}
                className={`cursor-pointer rounded-xl border-2 p-4 transition ${
                  planId === p.id ? "border-brand-700 bg-brand-50" : "border-slate-200 hover:border-brand-600/40"
                }`}
              >
                <input type="radio" name="plan_choice" value={p.id} checked={planId === p.id} onChange={() => setPlanId(p.id)} className="sr-only" />
                <span className="block text-sm font-bold">{p.name}</span>
                <span className="mt-1 block text-xl font-extrabold text-brand-700">{p.price}</span>
                <span className="block text-xs text-slate-500">{p.unit}</span>
              </label>
            ))}
          </div>
          {errors.plan && <p className="mt-2 text-xs text-red-600">{errors.plan}</p>}
        </fieldset>

        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="mb-4 text-lg font-bold">2. Your details</legend>
          <Field label="Name *" htmlFor="b-name" error={errors.name}>
            <input id="b-name" name="name" autoComplete="name" className={inputClass} />
          </Field>
          <Field label="Email *" htmlFor="b-email" error={errors.email}>
            <input id="b-email" name="email" type="email" autoComplete="email" className={inputClass} />
          </Field>
          <Field label="Phone" htmlFor="b-phone">
            <input id="b-phone" name="phone" type="tel" autoComplete="tel" className={inputClass} />
          </Field>
          <Field label="Preferred time" htmlFor="b-time" hint="e.g. Weekdays after 3pm">
            <input id="b-time" name="preferred_time" className={inputClass} />
          </Field>
          <Field label="What needs fixing? *" htmlFor="b-issue" error={errors.issue} className="sm:col-span-2">
            <textarea id="b-issue" name="issue" rows={4} placeholder="e.g. My laptop is very slow and Outlook keeps crashing" className={inputClass} />
          </Field>
        </fieldset>
        <Honeypot />
      </div>

      {/* Order summary */}
      <aside className="h-fit rounded-2xl bg-brand-800 p-6 text-white lg:sticky lg:top-28">
        <h2 className="text-sm font-bold uppercase tracking-wider text-gold-400">Order summary</h2>
        <p className="mt-4 font-bold">{plan.name}</p>
        <p className="text-sm text-white/70">{plan.description}</p>
        <div className="mt-5 flex items-center justify-between">
          <span className="text-sm text-white/80">Quantity</span>
          <div className="flex items-center rounded-lg bg-white/10">
            <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-9 w-9 place-items-center text-lg hover:text-gold-400">−</button>
            <span className="w-8 text-center font-bold" aria-live="polite">{qty}</span>
            <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(10, q + 1))} className="grid h-9 w-9 place-items-center text-lg hover:text-gold-400">+</button>
          </div>
        </div>
        <div className="mt-5 flex items-end justify-between border-t border-white/15 pt-5">
          <span className="text-sm text-white/80">Total</span>
          <span className="text-3xl font-extrabold">${total}</span>
        </div>
        <p className="mt-2 text-xs text-white/60">No payment now. We confirm the time first, then send a secure payment link.</p>
        <div className="mt-5"><FormAlert>{serverError}</FormAlert></div>
        <button type="submit" disabled={pending} className="inline-flex items-center justify-center gap-1.5 mt-4 w-full rounded-md bg-gold-500 py-4 text-sm font-bold uppercase tracking-wider text-brand-900 transition hover:bg-gold-400 disabled:opacity-60"><I name="check" />
          {pending ? "Booking…" : "Confirm booking"}
        </button>
      </aside>
    </form>
  );
}
