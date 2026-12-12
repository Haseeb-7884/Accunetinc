"use client";

import { useState, useTransition } from "react";
import Badge from "../../components/dashboard/Badge";
import { Empty, Panel } from "../../components/dashboard/ui";
import { useToast } from "../../components/dashboard/useToast";
import { setProductFeatured, setProductStatus } from "../../actions/admin";
import { cldImage } from "../../lib/cloudinary";
import { money } from "../../lib/format";
import I from "../../components/ui/I";

export type ReviewProduct = {
  id: string;
  code: string;
  title: string;
  description: string | null;
  category: string | null;
  price: number | null;
  currency: string;
  destination_url: string;
  image_url: string | null;
  commission_rate: number | null;
  status: string;
  featured: boolean;
  vendors: { company: string; commission_rate: number } | null;
  clicks: { count: number }[];
};

export default function ProductsReview({ products }: { products: ReviewProduct[] }) {
  const [items, setItems] = useState(products);
  const [lastProps, setLastProps] = useState(products);
  if (products !== lastProps) {
    setLastProps(products);
    setItems(products);
  }
  const [busy, startTransition] = useTransition();
  const [toast, show] = useToast();

  function act(id: string, change: Partial<ReviewProduct>, fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) {
    const before = items;
    setItems((l) => l.map((p) => (p.id === id ? { ...p, ...change } : p)));
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) setItems(before);
      show(res.ok ? res.message ?? "Done" : res.error ?? "Failed", !res.ok);
    });
  }

  if (!items.length) return <Panel><Empty title="No products here" text="Products vendors add, and your own products, appear here." /></Panel>;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((p) => {
        const img = cldImage(p.image_url, 500);
        const rate = p.commission_rate ?? p.vendors?.commission_rate ?? 0;
        return (
          <Panel key={p.id} className="flex flex-col overflow-hidden">
            <div className="relative aspect-[16/10] bg-brand-50">
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes and optimizes
                <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center text-sm text-slate-400">No image</div>
              )}
              <span className="absolute top-3 left-3"><Badge value={p.status} /></span>
              {p.featured && <span className="absolute top-3 right-3 rounded-full bg-gold-500 px-2 py-0.5 text-[11px] font-bold text-brand-900">★ Featured</span>}
            </div>
            <div className="flex flex-1 flex-col p-5">
              <p className="text-xs font-semibold text-brand-600">{p.vendors?.company ?? "Accunet · own product"}</p>
              <h3 className="mt-1 font-bold">{p.title}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-slate-500">{p.description}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-center text-xs">
                <div><p className="font-bold text-ink">{p.price !== null ? money(p.price, p.currency) : "—"}</p><p className="text-slate-500">Price</p></div>
                <div><p className="font-bold text-ink">{rate}%</p><p className="text-slate-500">Commission</p></div>
                <div><p className="font-bold text-ink">{p.clicks[0]?.count ?? 0}</p><p className="text-slate-500">Clicks</p></div>
              </div>
              <a href={p.destination_url} target="_blank" rel="noopener noreferrer" className="mt-3 truncate text-xs text-brand-700 hover:underline">{p.destination_url}</a>
              <div className="mt-4 flex flex-wrap gap-2 pt-1">
                {p.status !== "active" && (
                  <button disabled={busy} onClick={() => act(p.id, { status: "active" }, () => setProductStatus(p.id, "active"))} className="inline-flex items-center justify-center gap-1.5 rounded-md bg-green-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-green-700"><I name="approve" />Approve</button>
                )}
                {p.status === "pending" && (
                  <button disabled={busy} onClick={() => act(p.id, { status: "rejected" }, () => setProductStatus(p.id, "rejected"))} className="inline-flex items-center justify-center gap-1.5 rounded-md border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"><I name="ban" />Reject</button>
                )}
                {p.status === "active" && (
                  <>
                    <button disabled={busy} onClick={() => act(p.id, { featured: !p.featured }, () => setProductFeatured(p.id, !p.featured))} className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-bold text-ink hover:border-gold-500"><I name="star" />
                      {p.featured ? "Unfeature" : "Feature"}
                    </button>
                    <button disabled={busy} onClick={() => act(p.id, { status: "archived" }, () => setProductStatus(p.id, "archived"))} className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"><I name="archive" />Hide</button>
                  </>
                )}
              </div>
            </div>
          </Panel>
        );
      })}
      {toast}
    </div>
  );
}
