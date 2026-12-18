"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import Badge, { label } from "../../components/dashboard/Badge";
import { Empty, Panel } from "../../components/dashboard/ui";
import { confirmDialog } from "../../components/ui/toast";
import { useToast } from "../../components/dashboard/useToast";
import { deleteSubmission, updateSubmission } from "../../actions/admin";
import { dateTime, money, timeAgo } from "../../lib/format";
import I from "../../components/ui/I";
import { STATUSES, STATUS_INFO, isStatus, type TimelineEntry } from "../../lib/tracking";

export type Submission = {
  id: string;
  ref: string;
  type: "contact" | "ticket" | "booking";
  status: string;
  name: string;
  email: string;
  company: string | null;
  phone: string | null;
  subject: string | null;
  category: string | null;
  priority: string | null;
  message: string | null;
  plan_id: string | null;
  amount: number | null;
  payment_status: string;
  meta: Record<string, unknown>;
  admin_notes: string | null;
  created_at: string;
};



export default function InboxView({ rows, openId, status, q, type }: { rows: Submission[]; openId?: string; status: string; q: string; type: string }) {
  const router = useRouter();
  const path = usePathname();
  const [items, setItems] = useState(rows);
  const [selected, setSelected] = useState<string | null>(openId ?? null);
  const [search, setSearch] = useState(q);
  const [toast, show] = useToast();
  const [, startTransition] = useTransition();

  // Keep local rows in sync when the server sends a fresh list.
  const [lastRows, setLastRows] = useState(rows);
  if (rows !== lastRows) {
    setLastRows(rows);
    setItems(rows);
  }

  const current = useMemo(() => items.find((r) => r.id === selected) ?? null, [items, selected]);

  const go = (next: Record<string, string>) => {
    const p = new URLSearchParams(Object.entries({ type, status, q: search, ...next }).filter(([, v]) => v));
    router.replace(`${path}${p.size ? `?${p}` : ""}`, { scroll: false });
  };

  function patch(id: string, change: Partial<Submission> & { customer_note?: string }) {
    const before = items;
    const { customer_note: _note, ...visible } = change;
    void _note;
    setItems((list) => list.map((r) => (r.id === id ? { ...r, ...visible } : r))); // instant UI
    startTransition(async () => {
      const res = await updateSubmission(id, change as { status?: string; payment_status?: string; admin_notes?: string; customer_note?: string });
      if (!res.ok) {
        setItems(before);
        show(res.error, true);
      } else show(res.message ?? "Saved");
    });
  }

  async function remove(id: string) {
    if (!(await confirmDialog({ title: "Delete this submission?", text: "It will be removed permanently. This can't be undone.", confirmText: "Delete", tone: "danger" }))) return;
    startTransition(async () => {
      const res = await deleteSubmission(id);
      if (res.ok) {
        setItems((list) => list.filter((r) => r.id !== id));
        setSelected(null);
      }
      show(res.ok ? "Deleted" : res.error, !res.ok);
    });
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            go({ q: search });
          }}
          className="relative flex-1"
        >
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, subject or reference"
            className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-3 pl-10 text-sm outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-100"
          />
          <svg className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        </form>
        <select value={status} onChange={(e) => go({ status: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_INFO[s].admin}</option>)}
        </select>
      </div>

      <Panel>
        {items.length ? (
          <ul className="divide-y divide-slate-100">
            {items.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => setSelected(r.id)}
                  className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 sm:px-5 ${selected === r.id ? "bg-brand-50" : ""}`}
                >
                  <span className={`h-2 w-2 shrink-0 rounded-full ${r.status === "new" ? "bg-sky-500" : "bg-transparent"}`} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className={`truncate text-sm ${r.status === "new" ? "font-bold" : "font-semibold"}`}>{r.subject || "(no subject)"}</span>
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <Badge value={r.type} />
                      <span>{r.name}</span>
                      <span className="font-mono">{r.ref}</span>
                      {r.type === "booking" && r.amount !== null && <span className="font-semibold text-ink">{money(r.amount)}</span>}
                      {r.type === "booking" && <PayTag meta={r.meta} paid={r.payment_status === "paid"} />}
                    </span>
                  </span>
                  {r.type === "ticket" && r.priority && <Badge value={r.priority} className="max-sm:hidden" />}
                  <Badge value={r.status} />
                  <span className="w-14 text-right text-xs text-slate-400 max-md:hidden">{timeAgo(r.created_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="Nothing here" text={q || status ? "No submissions match these filters." : "New website submissions will show up here."} />
        )}
      </Panel>

      {/* Detail drawer */}
      {current && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Submission ${current.ref}`}>
          <button className="absolute inset-0 bg-brand-950/40 backdrop-blur-sm" aria-label="Close" onClick={() => setSelected(null)} />
          <div className="relative flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white px-6 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge value={current.type} />
                  <span className="font-mono text-xs text-slate-500">{current.ref}</span>
                </div>
                <h2 className="mt-1.5 text-lg font-bold">{current.subject || "(no subject)"}</h2>
                <p className="text-xs text-slate-500">{dateTime(current.created_at)}</p>
              </div>
              <button onClick={() => setSelected(null)} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-slate-500 hover:bg-slate-100"><I name="x" size={18} /></button>
            </div>

            <div className="space-y-6 px-6 py-5">
              <StatusUpdate key={`${current.id}-${current.status}`} current={current} onSave={(status, note) => patch(current.id, { status, customer_note: note })} />

              {current.type === "booking" && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-semibold text-slate-500">
                    Payment
                    <select value={current.payment_status} onChange={(e) => patch(current.id, { payment_status: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-ink">
                      {["unpaid", "paid", "refunded"].map((s) => <option key={s} value={s}>{label(s)}</option>)}
                    </select>
                  </label>
                  <div className="text-xs font-semibold text-slate-500">
                    Customer chose
                    <p className="mt-1 flex h-[38px] items-center"><PayTag meta={current.meta} paid={current.payment_status === "paid"} fallback="Not chosen yet" /></p>
                  </div>
                </div>
              )}

              <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-2 rounded-xl bg-slate-50 p-4 text-sm">
                <dt className="text-slate-500">From</dt><dd className="font-medium">{current.name}</dd>
                <dt className="text-slate-500">Email</dt><dd><a className="font-medium text-brand-700 hover:underline" href={`mailto:${current.email}?subject=${encodeURIComponent(`Re: [${current.ref}] ${current.subject ?? ""}`)}`}>{current.email}</a></dd>
                {current.phone && (<><dt className="text-slate-500">Phone</dt><dd><a className="font-medium text-brand-700" href={`tel:${current.phone}`}>{current.phone}</a></dd></>)}
                {current.company && (<><dt className="text-slate-500">Company</dt><dd>{current.company}</dd></>)}
                {current.category && (<><dt className="text-slate-500">Category</dt><dd>{current.category}</dd></>)}
                {current.priority && (<><dt className="text-slate-500">Priority</dt><dd><Badge value={current.priority} /></dd></>)}
                {current.type === "booking" && (<><dt className="text-slate-500">Order</dt><dd className="font-semibold">{current.subject} · {money(current.amount)}</dd></>)}
                {!!current.meta?.preferred_time && (<><dt className="text-slate-500">Preferred time</dt><dd>{String(current.meta.preferred_time)} {current.meta.timezone ? `(customer in ${String(current.meta.timezone)})` : ""}</dd></>)}
              </dl>

              {current.message && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Message</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{current.message}</p>
                </div>
              )}

              <History meta={current.meta} />

              {!!current.meta?.system && (
                <details className="rounded-xl border border-slate-200 p-4 text-sm">
                  <summary className="cursor-pointer font-semibold">System details</summary>
                  <pre className="mt-3 whitespace-pre-wrap font-mono text-xs text-slate-600">{String(current.meta.system)}</pre>
                </details>
              )}

              <form
                key={current.id}
                onSubmit={(e) => {
                  e.preventDefault();
                  patch(current.id, { admin_notes: String(new FormData(e.currentTarget).get("notes") ?? "") });
                }}
              >
                <label htmlFor="notes" className="text-xs font-bold uppercase tracking-wider text-slate-500">Internal notes</label>
                <textarea id="notes" name="notes" defaultValue={current.admin_notes ?? ""} rows={3} placeholder="Only admins can see this" className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-100" />
                <div className="mt-2 flex items-center justify-between">
                  <button type="button" onClick={() => remove(current.id)} className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-red-600 hover:underline"><I name="trash" />Delete</button>
                  <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-md bg-brand-700 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800"><I name="check" />Save notes</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {toast}
    </>
  );
}

/** "Pay now · Priority" / "Pay later" tag for a booking. */
function PayTag({ meta, paid, fallback }: { meta: Record<string, unknown>; paid: boolean; fallback?: string }) {
  if (paid) return <span className="inline-flex items-center rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-bold text-brand-700 ring-1 ring-inset ring-brand-700/20">Paid · Priority</span>;
  const c = meta?.pay_choice;
  if (c === "now") return <span className="inline-flex items-center rounded-full bg-green-500/10 px-2 py-0.5 text-[11px] font-bold text-green-700 ring-1 ring-inset ring-green-500/20">Pay now · Priority</span>;
  if (c === "later") return <span className="inline-flex items-center rounded-full bg-slate-500/10 px-2 py-0.5 text-[11px] font-bold text-slate-600 ring-1 ring-inset ring-slate-500/20">Pay later</span>;
  return fallback ? <span className="text-sm font-normal text-slate-400">{fallback}</span> : null;
}

/** Status + a note for the customer, saved together and shown on their tracking page. */
function StatusUpdate({ current, onSave }: { current: Submission; onSave: (status: string, note: string) => void }) {
  const [status, setStatus] = useState(current.status);
  const [note, setNote] = useState("");
  const dirty = status !== current.status || note.trim().length > 0;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!dirty) return;
        onSave(status, note.trim());
        setNote("");
      }}
      className="rounded-xl border border-brand-100 bg-brand-50/50 p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-brand-700">Update for the customer</h3>
        <Badge value={current.status} />
      </div>
      <label className="mt-3 block text-xs font-semibold text-slate-500">
        Status
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-ink">
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_INFO[s].admin}</option>)}
        </select>
      </label>
      <label className="mt-3 block text-xs font-semibold text-slate-500">
        Note for the customer <span className="font-normal text-slate-400">(optional, shown on their tracking page)</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={2000}
          placeholder={isStatus(status) ? STATUS_INFO[status].text : ""}
          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-100"
        />
      </label>
      <div className="mt-2 flex items-center justify-between gap-3">
        <a href={`/track?ref=${encodeURIComponent(current.ref)}`} target="_blank" rel="noopener" className="text-xs font-semibold text-brand-700 hover:underline">Customer&apos;s tracking page ↗</a>
        <button type="submit" disabled={!dirty} className="inline-flex items-center gap-1.5 rounded-md bg-brand-700 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-40"><I name="send" />Post update</button>
      </div>
    </form>
  );
}

/** The request's history, newest first, as the customer sees it. */
function History({ meta }: { meta: Record<string, unknown> }) {
  const list = (Array.isArray(meta?.timeline) ? (meta.timeline as TimelineEntry[]) : []).filter((t) => isStatus(t.status)).slice().reverse();
  if (!list.length) return null;
  return (
    <div>
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">History</h3>
      <ol className="mt-3 space-y-3 border-l-2 border-slate-100 pl-4">
        {list.map((t, i) => (
          <li key={i} className="relative text-sm">
            <span className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full bg-brand-600 ring-4 ring-white" aria-hidden />
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{STATUS_INFO[t.status].admin}</span>
              <span className="text-xs text-slate-400">{dateTime(t.at)} · {t.by === "team" ? "Team" : t.by === "customer" ? "Customer" : "Website"}</span>
            </p>
            {t.note && <p className="mt-0.5 whitespace-pre-wrap text-slate-600">{t.note}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}
