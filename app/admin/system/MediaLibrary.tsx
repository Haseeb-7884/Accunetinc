"use client";

import Image from "next/image";
import { useMemo, useState, useTransition } from "react";
import { deleteMediaAssets } from "../../actions/admin";
import { confirmDialog, toast } from "../../components/ui/toast";
import { cldImage } from "../../lib/cloudinary";
import { timeAgo } from "../../lib/format";
import type { CloudAsset } from "../../lib/systemStatus";
import I from "../../components/ui/I";

const bytes = (n: number) => (n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`);

export default function MediaLibrary({ assets, usage, folder }: { assets: CloudAsset[]; usage: Record<string, string>; folder: string }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<"all" | "used" | "unused">("all");
  const [q, setQ] = useState("");
  const [pending, start] = useTransition();

  const list = useMemo(
    () =>
      assets.filter((a) => {
        const used = !!usage[a.id];
        if (filter === "used" && !used) return false;
        if (filter === "unused" && used) return false;
        return !q || `${a.id} ${usage[a.id] ?? ""}`.toLowerCase().includes(q.toLowerCase());
      }),
    [assets, usage, filter, q],
  );
  const unusedCount = assets.filter((a) => !usage[a.id]).length;

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  async function remove(ids: string[]) {
    const inUse = ids.filter((id) => usage[id]);
    const ok = await confirmDialog({
      title: `Delete ${ids.length} image${ids.length === 1 ? "" : "s"}?`,
      text: inUse.length
        ? `${inUse.length} of them ${inUse.length === 1 ? "is" : "are"} used by products. The image will be removed from Cloudinary and from those products. This can't be undone.`
        : "They will be permanently removed from Cloudinary. This can't be undone.",
      confirmText: "Delete",
      tone: "danger",
    });
    if (!ok) return;
    start(async () => {
      const r = await deleteMediaAssets(ids);
      if (r.ok) {
        toast.success("Images deleted", r.message);
        setSelected(new Set());
      } else toast.error("Couldn't delete", r.error);
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-3">
        <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
          {(["all", "used", "unused"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`rounded-md px-3 py-1.5 capitalize transition ${filter === f ? "bg-white text-ink shadow-sm" : "text-slate-500 hover:text-ink"}`}>
              {f === "unused" ? `Unused (${unusedCount})` : f === "all" ? `All (${assets.length})` : "In use"}
            </button>
          ))}
        </div>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or product…" className="h-9 w-56 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-brand-600" />
        <div className="ml-auto flex items-center gap-2">
          {selected.size > 0 ? (
            <>
              <span className="text-sm text-slate-500">{selected.size} selected</span>
              <button onClick={() => setSelected(new Set())} className="inline-flex items-center justify-center gap-1.5 h-9 rounded-lg px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"><I name="x" />Clear</button>
              <button onClick={() => remove([...selected])} disabled={pending} className="inline-flex items-center justify-center gap-1.5 h-9 rounded-lg bg-red-600 px-3.5 text-sm font-bold text-white transition-colors hover:bg-red-700 disabled:opacity-60"><I name="trash" />
                {pending ? "Deleting…" : "Delete selected"}
              </button>
            </>
          ) : (
            list.length > 0 && <button onClick={() => setSelected(new Set(list.map((a) => a.id)))} className="inline-flex items-center justify-center gap-1.5 h-9 rounded-lg px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"><I name="select" />Select all</button>
          )}
        </div>
      </div>

      {list.length ? (
        <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
          {list.map((a) => {
            const isSel = selected.has(a.id);
            const used = usage[a.id];
            return (
              <div key={a.id} className={`group relative overflow-hidden rounded-xl bg-white ring-1 transition ${isSel ? "ring-2 ring-brand-600" : "ring-slate-200 hover:ring-slate-300"}`}>
                <button type="button" onClick={() => toggle(a.id)} className="block w-full text-left" aria-pressed={isSel} aria-label={`Select ${a.id}`}>
                  <div className="relative aspect-square bg-slate-50">
                    <Image src={cldImage(a.url, 240) ?? a.url} alt="" fill sizes="160px" className="object-cover" unoptimized />
                    <span className={`absolute top-2 left-2 grid h-5 w-5 place-items-center rounded-md border-2 text-[10px] font-bold transition ${isSel ? "border-brand-600 bg-brand-600 text-white" : "border-white bg-white/80 text-transparent opacity-0 group-hover:opacity-100"}`}>✓</span>
                    <span className={`absolute bottom-2 left-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${used ? "bg-green-600 text-white" : "bg-slate-900/70 text-white"}`}>{used ? "In use" : "Unused"}</span>
                  </div>
                  <div className="px-2 py-1.5">
                    <p className="truncate text-[11px] font-medium text-ink" title={used ?? a.id}>{used ?? a.id.split("/").pop()}</p>
                    <p className="text-[10px] text-slate-400">{bytes(a.bytes)} · {a.format} · {timeAgo(a.created)}</p>
                  </div>
                </button>
                <div className="absolute top-2 right-2 flex gap-1 opacity-0 transition group-hover:opacity-100">
                  <a href={a.url} target="_blank" rel="noopener noreferrer" className="grid h-7 w-7 place-items-center rounded-md bg-white/95 text-slate-600 shadow ring-1 ring-slate-200 hover:text-brand-700" aria-label="Open full image">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" /></svg>
                  </a>
                  <button onClick={() => remove([a.id])} disabled={pending} className="grid h-7 w-7 place-items-center rounded-md bg-white/95 text-red-600 shadow ring-1 ring-slate-200 hover:bg-red-50" aria-label="Delete image">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3" /></svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="px-5 py-12 text-center text-sm text-slate-500">
          {assets.length ? "No images match this filter." : <>No images in <span className="font-mono">{folder}</span> yet. Product images uploaded by vendors or admins will appear here.</>}
        </p>
      )}
    </div>
  );
}
