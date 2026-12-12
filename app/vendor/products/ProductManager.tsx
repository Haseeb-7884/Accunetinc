"use client";

import { useState, useTransition, type FormEvent } from "react";
import Badge from "../../components/dashboard/Badge";
import CopyButton from "../../components/dashboard/CopyButton";
import { Empty, Panel } from "../../components/dashboard/ui";
import { confirmDialog, toast } from "../../components/ui/toast";
import { useToast } from "../../components/dashboard/useToast";
import { archiveProduct, saveProduct } from "../../actions/vendor";
import { cldImage } from "../../lib/cloudinary";
import Modal, { FieldError, btnCancel, btnGhost, btnPrimary, modalInput, modalLabel } from "../../components/dashboard/Modal";
import ProductGallery, { appendGallery, galleryFrom, type Gallery } from "../../components/dashboard/ProductGallery";
import AttributesEditor from "../../components/dashboard/AttributesEditor";
import type { Attribute, GalleryImage } from "../../lib/productOptions";
import { money } from "../../lib/format";
import I from "../../components/ui/I";

export type VendorProduct = {
  id: string;
  code: string;
  title: string;
  description: string | null;
  category: string | null;
  price: number | null;
  currency: string;
  destination_url: string;
  image_url: string | null;
  image_public_id: string | null;
  gallery?: GalleryImage[] | null;
  attributes?: Attribute[] | null;
  commission_rate: number | null;
  status: string;
  clicks: { count: number }[];
};

const CATEGORIES = ["Software & SaaS", "Hardware & devices", "Networking", "Security", "Cloud & hosting", "Telephony / VoIP", "Training & courses", "Other"];

export default function ProductManager({ products, siteUrl, startOpen, defaultRate }: { products: VendorProduct[]; siteUrl: string; startOpen: boolean; defaultRate: number }) {
  const [editing, setEditing] = useState<VendorProduct | "new" | null>(startOpen ? "new" : null);
  const [toast, show] = useToast();
  const [busy, startTransition] = useTransition();

  return (
    <>
      <div className="flex justify-end">
        <button onClick={() => setEditing("new")} className="inline-flex items-center justify-center gap-1.5 rounded-md bg-gold-500 px-4 py-2.5 text-sm font-bold text-brand-900 hover:bg-gold-400"><I name="plus" />Add product</button>
      </div>

      {products.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p) => {
            const img = cldImage(p.image_url, 500);
            const link = `${siteUrl}/go/${p.code}`;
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
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-bold">{p.title}</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {p.price !== null ? money(p.price, p.currency) : "No price"} · {p.commission_rate ?? defaultRate}% · {p.clicks[0]?.count ?? 0} clicks
                  </p>
                  <div className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2">
                    <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-600">{link}</span>
                    {p.status === "active" && <CopyButton text={link} label="Copy" />}
                  </div>
                  <div className="mt-auto flex gap-2 pt-4">
                    <button onClick={() => setEditing(p)} className="inline-flex items-center justify-center gap-1.5 rounded-md bg-brand-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-800"><I name="edit" />Edit</button>
                    {p.status !== "archived" && (
                      <button
                        disabled={busy}
                        onClick={async () =>
                          (await confirmDialog({ title: `Archive "${p.title}"?`, text: "It will be hidden from the Deals page. You can contact us to restore it.", confirmText: "Archive", tone: "danger" })) &&
                          startTransition(async () => {
                            const res = await archiveProduct(p.id);
                            show(res.ok ? res.message ?? "Done" : res.error, !res.ok);
                          })
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                      ><I name="archive" />
                        Hide
                      </button>
                    )}
                  </div>
                </div>
              </Panel>
            );
          })}
        </div>
      ) : (
        <Panel><Empty title="No products yet" text="Add your first product. It goes live on the Deals page after a quick review." /></Panel>
      )}

      {editing && (
        <ProductEditor
          product={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(msg) => {
            setEditing(null);
            show(msg);
          }}
        />
      )}
      {toast}
    </>
  );
}

function ProductEditor({ product, onClose, onSaved }: { product: VendorProduct | null; onClose: () => void; onSaved: (msg: string) => void }) {
  const [gallery, setGallery] = useState<Gallery>(galleryFrom(product));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    if (submitter?.value === "draft") f.set("draft", "1");
    if (!gallery.main) {
      setErrors({ image: "Upload a main image." });
      toast.error("Main image required", "Add the front image before saving.");
      return;
    }
    appendGallery(f, gallery);
    startTransition(async () => {
      const res = await saveProduct(f);
      if (res.ok) return onSaved(res.message ?? "Saved");
      setErrors(res.fields ?? {});
      toast.error("Couldn't save product", res.error);
    });
  }

  return (
    <Modal
      title={product ? "Edit product" : "Add a product"}
      text="Products go live on the Deals page after a quick review."
      onClose={onClose}
      width="max-w-6xl"
      footer={
        <>
          <button type="button" className={btnCancel} onClick={onClose}><I name="x" />Cancel</button>
          <button type="submit" form="vendor-product" value="draft" disabled={pending} className={`${btnGhost} ring-1 ring-slate-200`}><I name="file" />Save draft</button>
          <button type="submit" form="vendor-product" value="submit" disabled={pending} className={btnPrimary}><I name="send" />{pending ? "Saving…" : "Submit for review"}</button>
        </>
      }
    >
      <form id="vendor-product" onSubmit={onSubmit} noValidate className="grid gap-5 lg:grid-cols-[230px_1fr_300px]">
        {product && <input type="hidden" name="id" value={product.id} />}
        <ProductGallery value={gallery} onChange={setGallery} error={errors.image} />

        <div className="grid content-start gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={modalLabel} htmlFor="p-title">Product name *</label>
            <input id="p-title" name="title" defaultValue={product?.title} className={modalInput} />
            <FieldError msg={errors.title} />
          </div>
          <div className="sm:col-span-2">
            <label className={modalLabel} htmlFor="p-url">Product page link *</label>
            <input id="p-url" name="destination_url" type="url" defaultValue={product?.destination_url} placeholder="https://yourstore.com/product" className={modalInput} />
            <FieldError msg={errors.destination_url} />
          </div>
          <div>
            <label className={modalLabel} htmlFor="p-price">Price</label>
            <div className="flex gap-2">
              <input id="p-price" name="price" type="number" min={0} step="0.01" defaultValue={product?.price ?? ""} className={modalInput} />
              <select name="currency" aria-label="Currency" defaultValue={product?.currency ?? "USD"} className={`${modalInput} w-24`}>
                {["USD", "EUR", "GBP", "CAD", "AUD", "PKR"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <FieldError msg={errors.price} />
          </div>
          <div>
            <label className={modalLabel} htmlFor="p-cat">Category</label>
            <select id="p-cat" name="category" defaultValue={product?.category ?? CATEGORIES[0]} className={modalInput}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={modalLabel} htmlFor="p-desc">Short description</label>
            <textarea id="p-desc" name="description" rows={4} defaultValue={product?.description ?? ""} placeholder="What it does and who it's for." className={`${modalInput} h-auto py-2`} />
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
          <AttributesEditor initial={product?.attributes ?? []} />
        </div>
      </form>
    </Modal>
  );
}
