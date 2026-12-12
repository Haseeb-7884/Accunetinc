"use client";

import { useState, useTransition } from "react";
import Badge from "../../components/dashboard/Badge";
import { Empty, Panel } from "../../components/dashboard/ui";
import { confirmDialog } from "../../components/ui/toast";
import { useToast } from "../../components/dashboard/useToast";
import { approveVendor, setVendorStatus, updateVendorTerms } from "../../actions/admin";
import { money, shortDate } from "../../lib/format";
import I from "../../components/ui/I";

export type AdminVendor = {
  id: string;
  company: string;
  contact_name: string;
  email: string;
  phone: string | null;
  website: string | null;
  category: string | null;
  description: string | null;
  commission_rate: number;
  status: string;
  admin_notes: string | null;
  user_id: string | null;
  created_at: string;
  products: { count: number }[];
  conversions: { commission: number; status: string }[];
};

export default function VendorsView({ vendors }: { vendors: AdminVendor[] }) {
  const [openId, setOpenId] = useState<string | null>(vendors.find((v) => v.status === "pending")?.id ?? null);
  const [busy, startTransition] = useTransition();
  const [toast, show] = useToast();

  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    startTransition(async () => {
      const res = await fn();
      show(res.ok ? res.message ?? "Done" : res.error ?? "Failed", !res.ok);
    });

  if (!vendors.length) return <Panel><Empty title="No vendors here" text="Applications from the Partners page appear here for review." /></Panel>;

  return (
    <div className="space-y-3">
      {vendors.map((v) => {
        const open = openId === v.id;
        const earned = v.conversions.filter((c) => c.status !== "rejected").reduce((a, c) => a + Number(c.commission), 0);
        return (
          <Panel key={v.id} className={open ? "ring-brand-600/40" : ""}>
            <button onClick={() => setOpenId(open ? null : v.id)} aria-expanded={open} className="flex w-full items-center gap-4 px-5 py-4 text-left">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 font-extrabold text-brand-700">{v.company.slice(0, 1).toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{v.company}</span>
                <span className="block truncate text-xs text-slate-500">{v.contact_name} · {v.email}</span>
              </span>
              <span className="hidden text-right text-xs text-slate-500 md:block">
                <span className="block font-semibold text-ink">{v.products[0]?.count ?? 0} products</span>
                {money(earned)} commission
              </span>
              <Badge value={v.status} />
              <svg className={`shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
            </button>

            {open && (
              <div className="grid gap-6 border-t border-slate-100 px-5 py-5 lg:grid-cols-2">
                <dl className="grid grid-cols-[100px_1fr] gap-x-3 gap-y-2 text-sm">
                  <dt className="text-slate-500">Website</dt>
                  <dd>{v.website ? <a href={v.website} target="_blank" rel="noopener noreferrer" className="break-all font-medium text-brand-700 hover:underline">{v.website}</a> : "—"}</dd>
                  <dt className="text-slate-500">Category</dt><dd>{v.category ?? "—"}</dd>
                  <dt className="text-slate-500">Phone</dt><dd>{v.phone ?? "—"}</dd>
                  <dt className="text-slate-500">Applied</dt><dd>{shortDate(v.created_at)}</dd>
                  <dt className="text-slate-500">Account</dt><dd>{v.user_id ? "Invited / active" : "Not invited yet"}</dd>
                  {v.description && (<><dt className="text-slate-500">About</dt><dd className="whitespace-pre-wrap text-slate-700">{v.description}</dd></>)}
                </dl>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
                    if (submitter?.value === "approve") run(() => approveVendor(v.id, Number(f.get("commission_rate"))));
                    else run(() => updateVendorTerms(v.id, f));
                  }}
                  className="space-y-3 rounded-xl bg-slate-50 p-4"
                >
                  <label className="block text-xs font-semibold text-slate-500">
                    Commission rate (%)
                    <input name="commission_rate" type="number" min={0} max={90} step="0.5" defaultValue={v.commission_rate} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-ink" />
                  </label>
                  <label className="block text-xs font-semibold text-slate-500">
                    Internal notes
                    <textarea name="admin_notes" rows={2} defaultValue={v.admin_notes ?? ""} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-ink" />
                  </label>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {v.status !== "approved" ? (
                      <button name="action" value="approve" disabled={busy} className="inline-flex items-center justify-center gap-1.5 rounded-md bg-green-600 px-4 py-2 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-60"><I name="approve" />
                        {v.status === "pending" ? "Approve & invite" : "Re-approve"}
                      </button>
                    ) : (
                      <button name="action" value="save" disabled={busy} className="inline-flex items-center justify-center gap-1.5 rounded-md bg-brand-700 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60"><I name="check" />Save terms</button>
                    )}
                    {v.status === "pending" && (
                      <button type="button" disabled={busy} onClick={() => run(() => setVendorStatus(v.id, "rejected"))} className="inline-flex items-center justify-center gap-1.5 rounded-md border border-red-200 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50"><I name="ban" />Reject</button>
                    )}
                    {v.status === "approved" && (
                      <button type="button" disabled={busy} onClick={async () => (await confirmDialog({ title: `Suspend ${v.company}?`, text: "Their live products will be hidden from the Deals page until you reactivate them.", confirmText: "Suspend", tone: "danger" })) && run(() => setVendorStatus(v.id, "suspended"))} className="inline-flex items-center justify-center gap-1.5 rounded-md border border-red-200 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50"><I name="pause" />Suspend</button>
                    )}
                  </div>
                </form>
              </div>
            )}
          </Panel>
        );
      })}
      {toast}
    </div>
  );
}
