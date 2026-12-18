"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { toast } from "../components/ui/toast";
import Link from "next/link";
import { submitBooking } from "../actions/forms";
import { PLANS } from "../components/remoteSupportConfig";
import { EMAIL } from "../lib/site";
import { Field, FormAlert, Honeypot, SuccessCard, inputClass } from "../components/ui/form";
import I from "../components/ui/I";
import PayChoice from "../components/PayChoice";
import CopyRef from "../components/CopyRef";
import PayPalLogo from "../components/paypal/PayPalLogo";

/** Our office hours, in our own time zone (San Ramon, CA). */
const TZ = "America/Los_Angeles";
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17];
const DAYS_AHEAD = 10; // weekdays offered

type Day = { iso: string; wd: string; day: string; month: string; long: string };

const hourLabel = (h: number) => `${((h + 11) % 12) + 1}:00 ${h < 12 ? "AM" : "PM"}`;

/** Today's date and hour in our time zone. */
function nowHere() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return { y: +parts.year, m: +parts.month, d: +parts.day, hour: +parts.hour };
}

/** The next weekdays, starting today if there's still a slot left. */
function upcomingDays(): { days: Day[]; todayIso: string; hour: number } {
  const n = nowHere();
  const days: Day[] = [];
  const f = (o: Intl.DateTimeFormatOptions, d: Date) => new Intl.DateTimeFormat("en-US", { ...o, timeZone: "UTC" }).format(d);
  for (let i = 0; days.length < DAYS_AHEAD && i < 30; i++) {
    const d = new Date(Date.UTC(n.y, n.m - 1, n.d + i));
    const wd = d.getUTCDay();
    if (wd === 0 || wd === 6) continue;
    if (i === 0 && n.hour + 1 >= HOURS[HOURS.length - 1]) continue;
    days.push({
      iso: d.toISOString().slice(0, 10),
      wd: f({ weekday: "short" }, d),
      day: f({ day: "numeric" }, d),
      month: f({ month: "short" }, d),
      long: f({ weekday: "long", month: "long", day: "numeric", year: "numeric" }, d),
    });
  }
  return { days, todayIso: new Date(Date.UTC(n.y, n.m - 1, n.d)).toISOString().slice(0, 10), hour: n.hour };
}

export default function BookingForm() {
  const [planId, setPlanId] = useState("single");
  const [cal, setCal] = useState<ReturnType<typeof upcomingDays> | null>(null);
  const [date, setDate] = useState("");
  const [hour, setHour] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState<null | { ref?: string }>(null);
  const [paidRef, setPaidRef] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const plan = PLANS.find((p) => p.id === planId) ?? PLANS[0];
  const day = cal?.days.find((d) => d.iso === date);
  const when = day && hour !== null ? `${day.long} at ${hourLabel(hour)} Pacific Time` : "";

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const p = q.get("plan");
    /* eslint-disable react-hooks/set-state-in-effect -- reads the link and the clock once after hydration */
    if (p && PLANS.some((x) => x.id === p)) setPlanId(p);
    if (q.has("paid")) setPaidRef(q.get("paid") || "");
    const c = upcomingDays();
    setCal(c);
    setDate(c.days[0]?.iso ?? "");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const slotGone = (h: number) => !!cal && date === cal.todayIso && h <= cal.hour + 1;

  function pickDay(iso: string) {
    setDate(iso);
    if (hour !== null && cal && iso === cal.todayIso && hour <= cal.hour + 1) setHour(null);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    f.set("plan", planId);
    f.set("preferred_time", when);
    f.set("preferred_date", date);
    f.set("preferred_hour", hour === null ? "" : String(hour));
    f.set("timezone", Intl.DateTimeFormat().resolvedOptions().timeZone);
    setServerError("");
    startTransition(async () => {
      const res = await submitBooking(f);
      if (res.ok) {
        toast.success("Booking received", `Booking number ${res.ref}. We'll confirm your time by email.`);
        return setDone({ ref: res.ref });
      }
      if ("offline" in res) {
        const body = `Plan: ${plan.name} (${plan.price} ${plan.unit})\n\n${f.get("issue")}\n\nPreferred time: ${when}\n${f.get("name")}\n${f.get("email")}\n${f.get("phone")}`;
        window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Booking: ${plan.name}`)}&body=${encodeURIComponent(body)}`;
        toast.info("Opening your email app", "Send the email to complete your booking.");
        return setDone({});
      }
      setErrors(res.fields ?? {});
      setServerError(res.error);
      toast.error("Couldn't send yet", res.error);
    });
  }

  if (paidRef !== null) {
    return (
      <SuccessCard
        title="Thank you, your payment went through"
        action={<Link href="/#remote-support" className="text-sm font-semibold text-brand-700 hover:underline">Back to remote support</Link>}
      >
        <p>
          PayPal has emailed you a receipt{paidRef ? <> for booking <span className="font-mono font-bold text-brand-700">{paidRef}</span></> : null}.
          We&apos;ll confirm your session time by email within one business day.
        </p>
      </SuccessCard>
    );
  }

  if (done) {
    return (
      <SuccessCard
        title={done.ref ? "Booking received" : "Your booking email is ready"}
        wide={!!done.ref}
        action={<Link href="/#remote-support" className="text-sm font-semibold text-brand-700 hover:underline">Back to remote support</Link>}
      >
        {done.ref ? (
          <>
            <p>
              Your booking number is <CopyRef value={done.ref} className="mx-1" />
              {when && <> for <b className="text-slate-800">{when}</b></>}. We&apos;ll email you within one business day to confirm the time.
            </p>
            <div className="mx-auto mt-6 max-w-2xl">
              <PayChoice refCode={done.ref} item={{ name: plan.name, amount: plan.amount, monthly: plan.id === "care" }} />
            </div>
            <p className="mt-6 text-sm">
              Check your booking any time on{" "}
              <Link href={`/track?ref=${encodeURIComponent(done.ref)}`} className="font-semibold text-brand-700 hover:underline">Track my request</Link>.
            </p>
          </>
        ) : (
          <p>Your email app should have opened with the booking details. Press send there and we&apos;ll confirm the time and payment.</p>
        )}
      </SuccessCard>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-8 rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-8">
        <fieldset className="min-w-0">
          <legend className="text-lg font-bold">1. Choose your plan</legend>
          <div className="mt-4 grid gap-2 sm:grid-cols-3 sm:gap-3">
            {PLANS.map((p) => (
              <label
                key={p.id}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 transition sm:block sm:p-4 ${
                  planId === p.id ? "border-brand-700 bg-brand-50" : "border-slate-200 hover:border-brand-600/40"
                }`}
              >
                <input type="radio" name="plan_choice" value={p.id} checked={planId === p.id} onChange={() => setPlanId(p.id)} className="sr-only" />
                <span className="block text-sm font-bold">{p.name}</span>
                <span className="shrink-0 text-right sm:text-left">
                  <span className="block text-lg font-extrabold text-brand-700 sm:mt-1 sm:text-xl">{p.price}</span>
                  <span className="block text-xs text-slate-500">{p.unit}</span>
                </span>
              </label>
            ))}
          </div>
          {errors.plan && <p className="mt-2 text-xs text-red-600">{errors.plan}</p>}
        </fieldset>

        <fieldset className="min-w-0">
          <legend className="flex w-full flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className="text-lg font-bold">2. Pick a date and time</span>
            <span className="text-xs font-semibold text-slate-500">Pacific Time · Mon–Fri</span>
          </legend>

          {!cal ? (
            <div className="mt-4 h-40 animate-pulse rounded-xl bg-slate-100" aria-hidden />
          ) : (
            <>
              <div className="-mx-1 mt-4 flex snap-x gap-2 overflow-x-auto px-1 pb-2" role="radiogroup" aria-label="Date">
                {cal.days.map((d) => {
                  const on = d.iso === date;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={d.long}
                      onClick={() => pickDay(d.iso)}
                      className={`flex w-[4.25rem] shrink-0 snap-start flex-col items-center rounded-xl border-2 py-2.5 transition ${
                        on ? "border-brand-700 bg-brand-700 text-white" : "border-slate-200 hover:border-brand-600/40"
                      }`}
                    >
                      <span className={`text-[11px] font-bold uppercase ${on ? "text-gold-400" : "text-slate-500"}`}>{d.iso === cal.todayIso ? "Today" : d.wd}</span>
                      <span className="text-xl font-extrabold leading-tight">{d.day}</span>
                      <span className={`text-[11px] ${on ? "text-white/75" : "text-slate-500"}`}>{d.month}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5" role="radiogroup" aria-label="Time">
                {HOURS.map((h) => {
                  const gone = slotGone(h);
                  const on = hour === h && !gone;
                  return (
                    <button
                      key={h}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={gone}
                      onClick={() => setHour(h)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border-2 px-1 py-2.5 text-sm font-semibold transition ${
                        on
                          ? "border-brand-700 bg-brand-50 text-brand-700"
                          : gone
                            ? "cursor-not-allowed border-slate-100 text-slate-300 line-through"
                            : "border-slate-200 text-slate-700 hover:border-brand-600/40"
                      }`}
                    >
                      <span className="hidden sm:inline"><I name="clock" /></span>
                      {hourLabel(h)}
                    </button>
                  );
                })}
              </div>
              {errors.preferred_time ? (
                <p className="mt-2 text-xs text-red-600">{errors.preferred_time}</p>
              ) : (
                <p className="mt-2 text-xs text-slate-500">Sessions last up to 60 minutes. We&apos;ll confirm this time by email, or suggest the closest free one.</p>
              )}
            </>
          )}
        </fieldset>

        <fieldset className="grid min-w-0 gap-5 sm:grid-cols-2">
          <legend className="mb-4 text-lg font-bold">3. Your details</legend>
          <Field label="Name *" htmlFor="b-name" error={errors.name}>
            <input id="b-name" name="name" autoComplete="name" className={inputClass} />
          </Field>
          <Field label="Email *" htmlFor="b-email" error={errors.email}>
            <input id="b-email" name="email" type="email" autoComplete="email" className={inputClass} />
          </Field>
          <Field label="Phone" htmlFor="b-phone" className="sm:col-span-2">
            <input id="b-phone" name="phone" type="tel" autoComplete="tel" className={inputClass} />
          </Field>
          <Field label="What needs fixing? *" htmlFor="b-issue" error={errors.issue} className="sm:col-span-2">
            <textarea id="b-issue" name="issue" rows={4} placeholder="e.g. My laptop is very slow and Outlook keeps crashing" className={inputClass} />
          </Field>
        </fieldset>
        <Honeypot />
      </div>

      {/* Order summary */}
      <aside className="h-fit overflow-hidden rounded-2xl bg-brand-800 text-white shadow-2xl shadow-brand-900/20 lg:sticky lg:top-28">
        <div className="p-5 sm:p-6">
          <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-gold-400">Order summary</h2>

          <div className="mt-4 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="font-bold">{plan.name}</p>
              <p className="mt-0.5 text-sm leading-snug text-white/65">{plan.description}</p>
            </div>
            <p className="shrink-0 text-right font-bold">{plan.price}</p>
          </div>

          <dl className="mt-5 space-y-2.5 rounded-xl bg-white/[0.07] p-4 text-sm ring-1 ring-white/10">
            <div className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-2 text-white/60"><I name="calendar" /> Date</dt>
              <dd className={day ? "font-semibold" : "text-white/45"}>{day ? `${day.wd}, ${day.month} ${day.day}` : "Not picked"}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-2 text-white/60"><I name="clock" /> Time</dt>
              <dd className={hour !== null ? "font-semibold" : "text-white/45"}>{hour !== null ? `${hourLabel(hour)} PT` : "Not picked"}</dd>
            </div>
          </dl>

          <div className="mt-5 flex items-baseline justify-between border-t border-white/15 pt-5">
            <span className="text-sm font-semibold text-white/80">Total</span>
            <span className="flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold">{plan.price}</span>
              <span className="text-xs text-white/55">{plan.unit}</span>
            </span>
          </div>

          <div className="mt-4"><FormAlert>{serverError}</FormAlert></div>
          <button type="submit" disabled={pending} className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-gold-500 py-4 text-sm font-bold uppercase tracking-wider text-brand-900 transition hover:bg-gold-400 disabled:opacity-60">
            <I name="check" />
            {pending ? "Booking…" : "Confirm booking"}
          </button>
          <p className="mt-3 text-center text-xs text-white/55">No charge now. Pay after booking or from our confirmation email.</p>
        </div>

        <div className="flex items-center justify-center gap-2.5 border-t border-white/10 bg-brand-900/40 px-6 py-3.5 text-xs text-white/70">
          <I name="lock" />
          <span>Secure checkout with</span>
          <span className="inline-flex items-center rounded bg-white px-1.5 py-0.5"><PayPalLogo className="text-sm" /></span>
        </div>
      </aside>
    </form>
  );
}
