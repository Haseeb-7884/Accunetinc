"use client";

import { useEffect, useRef, useState } from "react";
import { PAYPAL_LIVE, paypalUrl, type PayItem } from "../../lib/paypal";
import { SITE } from "../../lib/site";
import PayPalLogo from "./PayPalLogo";

/**
 * "Pay with PayPal" button. With the PayPal account connected it opens PayPal's secure
 * checkout; until then it opens a preview showing the customer exactly what will happen.
 */
export default function PayPalButton({ item, label, className = "" }: { item: PayItem; label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const cls = `inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#ffc439] px-5 py-3.5 text-sm font-bold text-[#003087] shadow-sm transition hover:brightness-95 ${className}`;
  const inner = (
    <>
      <span>{label ?? (item.monthly ? "Subscribe with" : "Pay with")}</span>
      <PayPalLogo className="text-lg" />
    </>
  );

  if (PAYPAL_LIVE) {
    return <a href={paypalUrl(item)} className={cls} rel="noopener">{inner}</a>;
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cls}>{inner}</button>
      {open && <Preview item={item} onClose={() => setOpen(false)} />}
    </>
  );
}

/** What PayPal's checkout will show, for the demo before the account is connected. */
function Preview({ item, onClose }: { item: PayItem; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/60"
      aria-label="PayPal checkout preview"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <PayPalLogo className="text-2xl" />
        <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full text-xl text-slate-500 hover:bg-slate-100">×</button>
      </div>
      <div className="space-y-4 px-5 py-5">
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200">
          <b>Preview.</b> Our PayPal account is being connected. Once it is, this button opens PayPal&apos;s secure checkout with the
          details below. Nothing is charged now.
        </p>
        <dl className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
          <Row k="Paying" v={SITE.name} />
          <Row k="For" v={item.name} />
          {item.ref && <Row k="Reference" v={item.ref} mono />}
          <Row k={item.monthly ? "Every month" : "Total"} v={`$${item.amount.toFixed(2)} USD`} bold />
        </dl>
        <ol className="space-y-1.5 text-sm text-slate-600">
          <li>1. You log in to PayPal, or pay as a guest with any debit or credit card.</li>
          <li>2. PayPal emails you a receipt straight away.</li>
          <li>3. We see the payment with your reference and confirm your session.</li>
          {item.monthly && <li>4. You can cancel the monthly plan anytime from your PayPal account.</li>}
        </ol>
        <div className="grid gap-2">
          <span className="inline-flex w-full cursor-not-allowed items-center justify-center rounded-full bg-[#0070ba] py-3 text-sm font-bold text-white opacity-60">Log in to PayPal</span>
          <span className="inline-flex w-full cursor-not-allowed items-center justify-center rounded-full border border-slate-300 py-3 text-sm font-bold text-slate-700 opacity-60">Pay with Debit or Credit Card</span>
        </div>
      </div>
    </dialog>
  );
}

function Row({ k, v, mono, bold }: { k: string; v: string; mono?: boolean; bold?: boolean }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-2.5 text-sm">
      <dt className="text-slate-500">{k}</dt>
      <dd className={`text-right ${mono ? "font-mono" : ""} ${bold ? "font-extrabold" : "font-semibold"}`}>{v}</dd>
    </div>
  );
}
