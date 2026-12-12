"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Deal } from "../lib/deals";
import { cldImage } from "../lib/cloudinary";
import { money } from "../lib/format";

export default function DealsGrid({ deals }: { deals: Deal[] }) {
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const categories = useMemo(() => [...new Set(deals.map((d) => d.category).filter(Boolean))] as string[], [deals]);
  const shown = deals.filter(
    (d) => (!cat || d.category === cat) && (!q || `${d.title} ${d.description} ${d.vendors?.company}`.toLowerCase().includes(q.toLowerCase())),
  );

  if (!deals.length) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center ring-1 ring-slate-200">
        <p className="text-lg font-bold">New deals are on the way</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">We&apos;re onboarding our first vendor partners. Check back soon, or ask us for a recommendation.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/#contact" className="rounded-md bg-brand-700 px-5 py-2.5 text-sm font-bold text-white">Ask for advice</Link>
          <Link href="/partners" className="rounded-md border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold">Become a vendor</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" aria-label="Search products" className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-100 sm:max-w-xs" />
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
          {["", ...categories].map((c) => (
            <button key={c || "all"} onClick={() => setCat(c)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${cat === c ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-700"}`}>
              {c || "All"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((d) => {
          const img = cldImage(d.image_url, 600);
          return (
            <article key={d.id} className="group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-700/10">
              <div className="relative aspect-[16/10] bg-gradient-to-br from-brand-700 to-sky-500">
                {img && (
                  // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes and optimizes
                  <img src={img} alt={d.title} loading="lazy" className="h-full w-full object-cover" />
                )}
                {d.featured && <span className="absolute top-3 left-3 rounded-full bg-gold-500 px-2.5 py-1 text-[11px] font-bold text-brand-900">★ Staff pick</span>}
              </div>
              <div className="flex flex-1 flex-col p-6">
                <p className="text-xs font-semibold text-brand-600">{d.vendors?.company ?? "Accunet"}{d.category ? ` · ${d.category}` : ""}</p>
                <h2 className="mt-1.5 text-lg font-bold leading-snug">{d.title}</h2>
                {d.description && <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-600">{d.description}</p>}
                {!!d.attributes?.length && (
                  <div className="mt-3 space-y-1.5">
                    {d.attributes.slice(0, 2).map((at) => (
                      <div key={at.name} className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-semibold text-slate-500">{at.name}:</span>
                        {at.values.slice(0, 6).map((v) =>
                          at.type === "color" ? (
                            <span key={v} title={v} className="h-4 w-4 rounded-full ring-1 ring-black/10" style={{ background: v }} />
                          ) : (
                            <span key={v} className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">{v}</span>
                          ),
                        )}
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="text-xl font-extrabold">{d.price !== null ? money(d.price, d.currency) : ""}</span>
                  <a href={`/go/${d.code}`} rel="sponsored nofollow" target="_blank" className="rounded-md bg-gold-500 px-4 py-2.5 text-sm font-bold text-brand-900 transition hover:bg-gold-400">
                    View deal →
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {!shown.length && <p className="mt-10 text-center text-sm text-slate-500">No products match your search.</p>}
    </>
  );
}
