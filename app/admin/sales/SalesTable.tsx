"use client";

import { useState, useTransition } from "react";
import Badge, { label } from "../../components/dashboard/Badge";
import { Empty, Panel } from "../../components/dashboard/ui";
import { useToast } from "../../components/dashboard/useToast";
import { setSaleStatus } from "../../actions/admin";
import { money, shortDate } from "../../lib/format";

export type Sale = {
  id: string;
  vendor_id: string;
  order_ref: string | null;
  amount: number;
  commission_rate: number;
  commission: number;
  status: string;
  source: string;
  created_at: string;
  vendors: { company: string } | null;
  products: { title: string } | null;
};

export default function SalesTable({ sales }: { sales: Sale[] }) {
  const [rows, setRows] = useState(sales);
  const [lastProps, setLastProps] = useState(sales);
  if (sales !== lastProps) {
    setLastProps(sales);
    setRows(sales);
  }
  const [, startTransition] = useTransition();
  const [toast, show] = useToast();

  function change(id: string, status: string) {
    const before = rows;
    setRows((r) => r.map((s) => (s.id === id ? { ...s, status } : s)));
    startTransition(async () => {
      const res = await setSaleStatus(id, status);
      if (!res.ok) setRows(before);
      show(res.ok ? res.message ?? "Saved" : res.error, !res.ok);
    });
  }

  return (
    <Panel title="Reported sales">
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-slate-500">
              <tr className="border-b border-slate-100">
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Vendor / product</th>
                <th className="px-3 py-3 font-semibold">Order</th>
                <th className="px-3 py-3 text-right font-semibold">Sale</th>
                <th className="px-3 py-3 text-right font-semibold">Commission</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 text-slate-500">{shortDate(s.created_at)}</td>
                  <td className="px-3 py-3">
                    <p className="font-semibold">{s.vendors?.company}</p>
                    <p className="text-xs text-slate-500">{s.products?.title ?? "—"} · via {s.source}</p>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs">{s.order_ref ?? "—"}</td>
                  <td className="px-3 py-3 text-right">{money(s.amount)}</td>
                  <td className="px-3 py-3 text-right font-semibold">{money(s.commission)} <span className="text-xs font-normal text-slate-400">({s.commission_rate}%)</span></td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <Badge value={s.status} />
                      <select aria-label="Change status" value={s.status} onChange={(e) => change(s.id, e.target.value)} className="rounded-md border border-slate-200 px-2 py-1 text-xs">
                        {["pending", "approved", "paid", "rejected"].map((o) => <option key={o} value={o}>{label(o)}</option>)}
                      </select>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No sales reported yet" text="Vendors report sales from their dashboard or automatically with a postback link." />
      )}
      {toast}
    </Panel>
  );
}
