"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { Panel } from "../../components/dashboard/ui";
import { useToast } from "../../components/dashboard/useToast";
import { Field, FormAlert, inputClass } from "../../components/ui/form";
import { reportSale } from "../../actions/vendor";
import I from "../../components/ui/I";

export default function ReportSaleForm({ products }: { products: { id: string; title: string }[] }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [toast, show] = useToast();
  const form = useRef<HTMLFormElement>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError("");
    startTransition(async () => {
      const res = await reportSale(f);
      if (res.ok) {
        form.current?.reset();
        setErrors({});
        return show(res.message ?? "Reported");
      }
      setErrors(res.fields ?? {});
      setError(res.error);
    });
  }

  return (
    <Panel title="Report a sale">
      <form ref={form} onSubmit={onSubmit} noValidate className="space-y-4 p-5">
        <Field label="Product" htmlFor="s-prod">
          <select id="s-prod" name="product_id" className={inputClass} defaultValue="">
            <option value="">Choose a product</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Order number *" htmlFor="s-order" error={errors.order_ref}>
            <input id="s-order" name="order_ref" className={inputClass} />
          </Field>
          <Field label="Sale amount *" htmlFor="s-amount" error={errors.amount}>
            <input id="s-amount" name="amount" type="number" min={0} step="0.01" className={inputClass} />
          </Field>
        </div>
        <Field label="Click ID" htmlFor="s-click" error={errors.click_id} hint="Optional. From the click_id in the order's landing URL.">
          <input id="s-click" name="click_id" className={inputClass} />
        </Field>
        <FormAlert>{error}</FormAlert>
        <button type="submit" disabled={pending} className="inline-flex items-center justify-center gap-1.5 w-full rounded-md bg-brand-700 py-3 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60"><I name="send" />
          {pending ? "Reporting…" : "Report sale"}
        </button>
      </form>
      {toast}
    </Panel>
  );
}
