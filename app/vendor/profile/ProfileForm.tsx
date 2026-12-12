"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Panel } from "../../components/dashboard/ui";
import { useToast } from "../../components/dashboard/useToast";
import { Field, FormAlert, inputClass } from "../../components/ui/form";
import { updateVendorProfile } from "../../actions/vendor";
import type { Vendor } from "../../lib/auth";
import I from "../../components/ui/I";

export default function ProfileForm({ vendor }: { vendor: Vendor }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [toast, show] = useToast();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError("");
    startTransition(async () => {
      const res = await updateVendorProfile(f);
      if (res.ok) {
        setErrors({});
        return show(res.message ?? "Saved");
      }
      setErrors(res.fields ?? {});
      setError(res.error);
    });
  }

  return (
    <Panel className="max-w-3xl">
      <form onSubmit={onSubmit} noValidate className="grid gap-5 p-6 sm:grid-cols-2">
        <Field label="Company name" htmlFor="pf-company"><input id="pf-company" name="company" defaultValue={vendor.company} className={inputClass} /></Field>
        <Field label="Contact name" htmlFor="pf-name"><input id="pf-name" name="contact_name" defaultValue={vendor.contact_name} className={inputClass} /></Field>
        <Field label="Email" htmlFor="pf-email" hint="Contact us to change your login email."><input id="pf-email" value={vendor.email} disabled className={`${inputClass} bg-slate-50 text-slate-500`} /></Field>
        <Field label="Phone" htmlFor="pf-phone"><input id="pf-phone" name="phone" defaultValue={vendor.phone ?? ""} className={inputClass} /></Field>
        <Field label="Website" htmlFor="pf-web" error={errors.website}><input id="pf-web" name="website" defaultValue={vendor.website ?? ""} className={inputClass} /></Field>
        <Field label="Category" htmlFor="pf-cat"><input id="pf-cat" name="category" defaultValue={vendor.category ?? ""} className={inputClass} /></Field>
        <Field label="About your company" htmlFor="pf-desc" className="sm:col-span-2"><textarea id="pf-desc" name="description" rows={4} defaultValue={vendor.description ?? ""} className={inputClass} /></Field>
        <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
          <p className="text-sm text-slate-500">Commission rate: <strong className="text-ink">{vendor.commission_rate}%</strong> (set by Accunet)</p>
          <button type="submit" disabled={pending} className="inline-flex items-center justify-center gap-1.5 rounded-md bg-brand-700 px-6 py-3 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60"><I name="check" />{pending ? "Saving…" : "Save profile"}</button>
        </div>
        <div className="sm:col-span-2"><FormAlert>{error}</FormAlert></div>
      </form>
      {toast}
    </Panel>
  );
}
