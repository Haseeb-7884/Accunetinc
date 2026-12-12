"use client";

import { Fragment, useState, useTransition } from "react";
import { setProductCommission, setVendorCommission, settleVendorSales, type ActionResult } from "../../actions/admin";
import Badge from "../../components/dashboard/Badge";
import { Empty, Panel } from "../../components/dashboard/ui";
import { confirmDialog } from "../../components/ui/toast";
import { useToast } from "../../components/dashboard/useToast";
import { money } from "../../lib/format";
import I from "../../components/ui/I";

export type CommissionVendor = {
  id: string; company: string; email: string; status: string; rate: number;
  products: { id: string; title: string; price: number | null; currency: string; status: string; commission_rate: number | null }[];
  sales: number; orders: number; pending: number; approved: number; paid: number;
};

function RateInput({ value, placeholder, onSave, label }: { value: number | null; placeholder?: string; onSave: (v: string) => Promise<ActionResult>; label: string }) {
  const [draft, setDraft] = useState(value === null ? "" : String(value));
  const [pending, start] = useTransition();
  const [toast, show] = useToast();
  const dirty = draft !== (value === null ? "" : String(value));
  const save = () =>
    start(async () => {
      const r = await onSave(draft);
      show(r.ok ? r.message ?? "Saved" : r.error, !r.ok);
    });
  return (
    <div className="flex items-center gap-1.5">
      <div className="relative">
        <input
          aria-label={label}
          inputMode="decimal"
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value.replace(/[^\d.]/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && dirty && save()}
          className="h-9 w-20 rounded-lg border border-slate-200 pr-6 pl-2.5 text-sm font-semibold outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
        />
        <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-xs text-slate-400">%</span>
      </div>
      {dirty && (
        <button onClick={save} disabled={pending} className="inline-flex items-center justify-center gap-1.5 h-9 rounded-lg bg-brand-700 px-3 text-xs font-bold text-white hover:bg-brand-800 disabled:opacity-60"><I name="check" />
          {pending ? "…" : "Save"}
        </button>
      )}
      {toast}
    </div>
  );
}

function SettleButton({ vendorId, from, amount }: { vendorId: string; from: "pending" | "approved"; amount: number }) {
  const [pending, start] = useTransition();
  const [toast, show] = useToast();
  if (!amount) return null;
  const text = from === "pending" ? "Approve" : "Mark paid";
  return (
    <>
      <button
        disabled={pending}
        onClick={() => {
          start(async () => {
            const ok = await confirmDialog({ title: from === "pending" ? "Approve pending sales?" : "Mark commission as paid?", text: `${money(amount)} of commission for this vendor will be marked ${from === "pending" ? "approved" : "paid"}.`, confirmText: text });
            if (!ok) return;
            const r = await settleVendorSales(vendorId, from);
            show(r.ok ? r.message ?? "Done" : r.error, !r.ok);
          });
        }}
        className={`h-8 rounded-lg px-2.5 text-xs font-bold transition-colors disabled:opacity-60 ${from === "pending" ? "border border-slate-200 text-slate-700 hover:bg-slate-50" : "bg-green-600 text-white hover:bg-green-700"}`}
      >
        {pending ? "…" : text}
      </button>
      {toast}
    </>
  );
}

export default function CommissionTable({ vendors }: { vendors: CommissionVendor[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const list = vendors.filter((v) => (v.company + v.email).toLowerCase().includes(q.toLowerCase()));

  if (!vendors.length) return <Panel><Empty title="No vendors yet" text="Once you approve vendors, you can manage their commission here." /></Panel>;

  return (
    <Panel
      title="Vendors"
      action={<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search vendors…" className="h-9 w-48 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-brand-600" />}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3">Vendor</th>
              <th className="px-3 py-3">Rate</th>
              <th className="px-3 py-3 text-right">Sales</th>
              <th className="px-3 py-3 text-right">Pending</th>
              <th className="px-3 py-3 text-right">Owed</th>
              <th className="px-3 py-3 text-right">Paid</th>
              <th className="px-5 py-3 text-right">Settle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((v) => {
              const overrides = v.products.filter((p) => p.commission_rate !== null).length;
              const isOpen = open === v.id;
              return (
                <Fragment key={v.id}>
                  <tr className="align-middle hover:bg-slate-50/60">
                    <td className="px-5 py-3">
                      <button onClick={() => setOpen(isOpen ? null : v.id)} className="flex items-center gap-3 text-left" aria-expanded={isOpen}>
                        <svg className={`shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-90" : ""}`} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M9 6l6 6-6 6" /></svg>
                        <span>
                          <span className="flex items-center gap-2 font-semibold text-ink">{v.company} <Badge value={v.status} /></span>
                          <span className="block text-xs text-slate-500">{v.products.length} product{v.products.length === 1 ? "" : "s"}{overrides ? ` · ${overrides} custom rate${overrides === 1 ? "" : "s"}` : ""}</span>
                        </span>
                      </button>
                    </td>
                    <td className="px-3 py-3"><RateInput label={`${v.company} commission`} value={v.rate} onSave={(val) => setVendorCommission(v.id, val)} /></td>
                    <td className="px-3 py-3 text-right"><span className="font-semibold">{money(v.sales)}</span><span className="block text-xs text-slate-500">{v.orders} order{v.orders === 1 ? "" : "s"}</span></td>
                    <td className="px-3 py-3 text-right text-slate-600">{money(v.pending)}</td>
                    <td className="px-3 py-3 text-right font-semibold text-gold-600">{money(v.approved)}</td>
                    <td className="px-3 py-3 text-right text-green-700">{money(v.paid)}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1.5">
                        <SettleButton vendorId={v.id} from="pending" amount={v.pending} />
                        <SettleButton vendorId={v.id} from="approved" amount={v.approved} />
                        {!v.pending && !v.approved && <span className="text-xs text-slate-400">Nothing due</span>}
                      </div>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="bg-slate-50/70">
                      <td colSpan={7} className="px-5 py-4">
                        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Product rates · leave blank to use the vendor rate ({v.rate}%)</p>
                        {v.products.length ? (
                          <div className="grid gap-2 md:grid-cols-2">
                            {v.products.map((p) => (
                              <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200">
                                <div className="min-w-0">
                                  <p className="truncate font-medium">{p.title}</p>
                                  <p className="text-xs text-slate-500">{p.price !== null ? money(p.price, p.currency) : "No price"} · <span className="capitalize">{p.status}</span></p>
                                </div>
                                <RateInput label={`${p.title} commission`} value={p.commission_rate} placeholder={String(v.rate)} onSave={(val) => setProductCommission(p.id, val)} />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500">This vendor hasn&apos;t added products yet.</p>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
