"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "../components/ui/toast";
import { applyVendor } from "../actions/forms";
import { EMAIL } from "../lib/site";
import { Field, FormAlert, Honeypot, SuccessCard, inputClass } from "../components/ui/form";
import I from "../components/ui/I";

const CATEGORIES = ["Software & SaaS", "Hardware & devices", "Networking", "Security", "Cloud & hosting", "Telephony / VoIP", "Training & courses", "Other"];

export default function VendorApplyForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState<null | { ref?: string }>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setServerError("");
    startTransition(async () => {
      const res = await applyVendor(f);
      if (res.ok) {
        toast.success("Application submitted", `Reference ${res.ref}. We review applications within 2 business days.`);
        return setDone({ ref: res.ref });
      }
      if ("offline" in res) {
        const body = ["company", "contact_name", "email", "phone", "website", "category", "description"].map((k) => `${k}: ${f.get(k) ?? ""}`).join("\n");
        window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Partner application: ${f.get("company")}`)}&body=${encodeURIComponent(body)}`;
        toast.info("Opening your email app", "Send the email to complete your application.");
        return setDone({});
      }
      setErrors(res.fields ?? {});
      setServerError(res.error);
      toast.error("Couldn't send yet", res.error);
    });
  }

  if (done) {
    return (
      <SuccessCard title={done.ref ? "Application received" : "Your application email is ready"}>
        {done.ref ? (
          <p>
            Thanks! Your application <span className="font-mono font-bold text-brand-700">{done.ref}</span> is with our partnerships team. Once approved, you&apos;ll
            get an email invite to set your password and open your vendor dashboard.
          </p>
        ) : (
          <p>Your email app should have opened with your application. Press send there and we&apos;ll be in touch.</p>
        )}
      </SuccessCard>
    );
  }

  return (
    <form id="apply" onSubmit={onSubmit} noValidate className="scroll-mt-28 rounded-2xl bg-white p-6 shadow-xl shadow-brand-950/10 ring-1 ring-slate-200 sm:p-10">
      <h2 className="text-xl font-bold sm:text-2xl">Apply to become a vendor partner</h2>
      <p className="mt-1 text-sm text-slate-500">Takes about two minutes. Fields marked * are required.</p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Field label="Company name *" htmlFor="v-company" error={errors.company}>
          <input id="v-company" name="company" autoComplete="organization" className={inputClass} />
        </Field>
        <Field label="Your name *" htmlFor="v-name" error={errors.contact_name}>
          <input id="v-name" name="contact_name" autoComplete="name" className={inputClass} />
        </Field>
        <Field label="Work email *" htmlFor="v-email" error={errors.email}>
          <input id="v-email" name="email" type="email" autoComplete="email" className={inputClass} />
        </Field>
        <Field label="Phone" htmlFor="v-phone">
          <input id="v-phone" name="phone" type="tel" autoComplete="tel" className={inputClass} />
        </Field>
        <Field label="Website *" htmlFor="v-web" error={errors.website}>
          <input id="v-web" name="website" type="url" placeholder="https://" className={inputClass} />
        </Field>
        <Field label="Product category" htmlFor="v-cat">
          <select id="v-cat" name="category" className={inputClass} defaultValue={CATEGORIES[0]}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="What do you sell?" htmlFor="v-desc" className="sm:col-span-2">
          <textarea id="v-desc" name="description" rows={4} placeholder="Tell us about your products and who they're for." className={inputClass} />
        </Field>
        <label className="flex items-start gap-3 text-sm sm:col-span-2">
          <input type="checkbox" name="agree" className="mt-0.5 h-4 w-4 accent-brand-700" />
          <span>
            I agree to the partner terms: Accunet earns a commission on sales made through its links, and I&apos;ll report those sales honestly.
            {errors.agree && <span className="block text-xs text-red-600">{errors.agree}</span>}
          </span>
        </label>
      </div>
      <Honeypot />
      <div className="mt-6"><FormAlert>{serverError}</FormAlert></div>
      <button type="submit" disabled={pending} className="inline-flex items-center justify-center gap-1.5 mt-6 w-full rounded-md bg-brand-700 px-6 py-4 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-brand-800 disabled:opacity-60"><I name="send" />
        {pending ? "Sending…" : "Submit application"}
      </button>
    </form>
  );
}
