"use client";

import { useState, useTransition, type FormEvent } from "react";
import { createVendor } from "../../actions/admin";
import Modal, { AddButton, FieldError, btnCancel, btnPrimary, modalInput, modalLabel } from "../../components/dashboard/Modal";
import { toast } from "../../components/ui/toast";
import I from "../../components/ui/I";

const CATEGORIES = ["Hardware", "Software", "Cloud & hosting", "Security", "Networking", "Phones & VoIP", "Accessories", "Services", "Other"];

export default function AddVendor() {
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    start(async () => {
      const r = await createVendor(f);
      if (r.ok) {
        toast.success("Vendor added", r.message);
        setErrors({});
        setOpen(false);
      } else {
        setErrors(r.fields ?? {});
        toast.error("Couldn't add vendor", r.error);
      }
    });
  }

  return (
    <>
      <AddButton onClick={() => setOpen(true)}>Add vendor</AddButton>
      {open && (
        <Modal
          title="Add a vendor"
          text="Register a partner directly. Approving sends them an email invite to set their password."
          onClose={() => setOpen(false)}
          footer={
            <>
              <button type="button" className={btnCancel} onClick={() => setOpen(false)}><I name="x" />Cancel</button>
              <button type="submit" form="add-vendor" className={btnPrimary} disabled={pending}><I name="plus" />{pending ? "Adding…" : "Add vendor"}</button>
            </>
          }
        >
          <form id="add-vendor" onSubmit={submit} noValidate className="grid gap-x-5 gap-y-4 lg:grid-cols-3">
            <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={modalLabel} htmlFor="v-company">Company name *</label>
                <input id="v-company" name="company" className={modalInput} placeholder="TechParts Co" />
                <FieldError msg={errors.company} />
              </div>
              <div>
                <label className={modalLabel} htmlFor="v-contact">Contact person *</label>
                <input id="v-contact" name="contact_name" className={modalInput} placeholder="Jane Smith" />
                <FieldError msg={errors.contact_name} />
              </div>
              <div>
                <label className={modalLabel} htmlFor="v-email">Email *</label>
                <input id="v-email" name="email" type="email" className={modalInput} placeholder="partners@company.com" />
                <FieldError msg={errors.email} />
              </div>
              <div>
                <label className={modalLabel} htmlFor="v-phone">Phone</label>
                <input id="v-phone" name="phone" className={modalInput} placeholder="+1 555 000 0000" />
              </div>
              <div>
                <label className={modalLabel} htmlFor="v-web">Website</label>
                <input id="v-web" name="website" className={modalInput} placeholder="https://company.com" />
                <FieldError msg={errors.website} />
              </div>
              <div>
                <label className={modalLabel} htmlFor="v-cat">Category</label>
                <select id="v-cat" name="category" className={modalInput} defaultValue="">
                  <option value="">Choose…</option>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={modalLabel} htmlFor="v-desc">What they sell</label>
                <textarea id="v-desc" name="description" rows={3} className={`${modalInput} h-auto py-2`} placeholder="Short description of their products" />
              </div>
            </div>
            <div className="space-y-4 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
              <p className="text-sm font-bold text-ink">Partnership terms</p>
              <div>
                <label className={modalLabel} htmlFor="v-rate">Commission rate *</label>
                <div className="relative">
                  <input id="v-rate" name="commission_rate" inputMode="decimal" defaultValue="10" className={`${modalInput} pr-8`} />
                  <span className="absolute top-1/2 right-3 -translate-y-1/2 text-sm text-slate-400">%</span>
                </div>
                <FieldError msg={errors.commission_rate} />
                <p className="mt-1 text-xs text-slate-500">What the vendor pays you on each sale.</p>
              </div>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg bg-white p-3 ring-1 ring-slate-200">
                <input type="checkbox" name="approve" defaultChecked className="mt-0.5 h-4 w-4 accent-brand-700" />
                <span className="text-sm">
                  <span className="block font-semibold">Approve now & send invite</span>
                  <span className="text-xs text-slate-500">They get an email to set a password and can add products right away.</span>
                </span>
              </label>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
