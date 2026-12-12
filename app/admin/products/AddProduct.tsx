"use client";

import { useState, useTransition, type FormEvent } from "react";
import { createProduct } from "../../actions/admin";
import ProductGallery, { appendGallery, galleryFrom, type Gallery } from "../../components/dashboard/ProductGallery";
import AttributesEditor from "../../components/dashboard/AttributesEditor";
import Modal, { AddButton, FieldError, btnCancel, btnGhost, btnPrimary, modalInput, modalLabel } from "../../components/dashboard/Modal";
import { toast } from "../../components/ui/toast";
import I from "../../components/ui/I";

export type VendorOption = { id: string; company: string; commission_rate: number };
const CATEGORIES = ["Laptops & PCs", "Accessories", "Networking", "Software", "Cloud & hosting", "Security", "Phones & VoIP", "Services", "Other"];

export default function AddProduct({ vendors }: { vendors: VendorOption[] }) {
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [gallery, setGallery] = useState<Gallery>(galleryFrom(null));
  const [vendorId, setVendorId] = useState("");
  const [pending, start] = useTransition();
  const vendor = vendors.find((v) => v.id === vendorId);

  function close() {
    setOpen(false);
    setErrors({});
    setGallery(galleryFrom(null));
    setVendorId("");
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!gallery.main) {
      setErrors({ image: "Upload a main image." });
      toast.error("Main image required", "Add the front image before saving.");
      return;
    }
    appendGallery(f, gallery);
    start(async () => {
      const r = await createProduct(f);
      if (r.ok) {
        toast.success("Product added", r.message);
        close();
      } else {
        setErrors(r.fields ?? {});
        toast.error("Couldn't add product", r.error);
      }
    });
  }

  return (
    <>
      <AddButton onClick={() => setOpen(true)}>Add product</AddButton>
      {open && (
        <Modal
          title="Add a product"
          text="List a product for a vendor, or as Accunet's own product with no vendor."
          onClose={close}
          width="max-w-6xl"
          footer={
            <>
              <button type="button" className={btnCancel} onClick={close}><I name="x" />Cancel</button>
              <button type="submit" form="add-product" name="status" value="draft" className={`inline-flex items-center justify-center gap-1.5 ${btnGhost} ring-1 ring-slate-200`} disabled={pending}><I name="file" />Save as draft</button>
              <button type="submit" form="add-product" name="status" value="active" className={btnPrimary} disabled={pending}><I name="check" />{pending ? "Saving…" : "Publish product"}</button>
            </>
          }
        >
          <form
            id="add-product"
            onSubmit={(e) => {
              const btn = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
              const input = e.currentTarget.elements.namedItem("status") as HTMLInputElement;
              input.value = btn?.value ?? "active";
              submit(e);
            }}
            noValidate
            className="grid gap-5 lg:grid-cols-[230px_1fr_300px]"
          >
            <input type="hidden" name="status" defaultValue="active" />
            <ProductGallery value={gallery} onChange={setGallery} error={errors.image} />

            <div className="grid content-start gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={modalLabel} htmlFor="p-title">Product name *</label>
                <input id="p-title" name="title" className={modalInput} placeholder="Logitech MX Keys wireless keyboard" />
                <FieldError msg={errors.title} />
              </div>
              <div className="sm:col-span-2">
                <label className={modalLabel} htmlFor="p-url">Product link *</label>
                <input id="p-url" name="destination_url" className={modalInput} placeholder="https://vendor.com/product or /book" />
                <FieldError msg={errors.destination_url} />
              </div>
              <div>
                <label className={modalLabel} htmlFor="p-price">Price</label>
                <div className="flex gap-2">
                  <input id="p-price" name="price" inputMode="decimal" className={modalInput} placeholder="99.00" />
                  <select name="currency" className={`${modalInput} w-24`} defaultValue="USD" aria-label="Currency">
                    <option>USD</option><option>EUR</option><option>GBP</option><option>CAD</option>
                  </select>
                </div>
                <FieldError msg={errors.price} />
              </div>
              <div>
                <label className={modalLabel} htmlFor="p-cat">Category</label>
                <select id="p-cat" name="category" className={modalInput} defaultValue="">
                  <option value="">Choose…</option>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={modalLabel} htmlFor="p-desc">Description</label>
                <textarea id="p-desc" name="description" rows={3} className={`${modalInput} h-auto py-2`} placeholder="Why customers will love it" />
              </div>
            </div>

            <div className="space-y-3 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
              <div>
                <label className={modalLabel} htmlFor="p-vendor">Vendor</label>
                <select id="p-vendor" name="vendor_id" className={modalInput} value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
                  <option value="">None, Accunet&apos;s own product</option>
                  {vendors.map((v) => <option key={v.id} value={v.id}>{v.company}</option>)}
                </select>
                <p className="mt-1 text-xs text-slate-500">{vendor ? "Sales through this link earn you commission." : "No commission: you sell this directly."}</p>
              </div>
              {vendor && (
                <div>
                  <label className={modalLabel} htmlFor="p-rate">Commission</label>
                  <div className="relative">
                    <input id="p-rate" name="commission_rate" inputMode="decimal" placeholder={`${vendor.commission_rate} (vendor rate)`} className={`${modalInput} pr-8`} />
                    <span className="absolute top-1/2 right-3 -translate-y-1/2 text-sm text-slate-400">%</span>
                  </div>
                  <FieldError msg={errors.commission_rate} />
                </div>
              )}
              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200">
                <input type="checkbox" name="featured" className="h-4 w-4 accent-brand-700" />
                <span className="text-sm font-semibold">Feature on Deals page</span>
              </label>
              <AttributesEditor />
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
