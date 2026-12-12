"use client";

import { useState } from "react";
import ImageUpload, { uploadToCloudinary, type UploadedImage } from "./ImageUpload";
import { toast } from "../ui/toast";
import I from "../ui/I";

export type Gallery = { main: UploadedImage; extra: [UploadedImage, UploadedImage] };

/** Main (required) image plus two extra images, with a "select up to 3 at once" bulk upload. */
export default function ProductGallery({ value, onChange, error }: { value: Gallery; onChange: (g: Gallery) => void; error?: string }) {
  const [busy, setBusy] = useState(0);

  async function bulk(files: FileList) {
    const slots = [value.main, ...value.extra];
    const free = slots.map((s, i) => (s ? -1 : i)).filter((i) => i >= 0);
    const picked = Array.from(files).slice(0, free.length);
    if (!free.length) return toast.info("All 3 image slots are full", "Remove one to upload another.");
    if (files.length > free.length) toast.info(`Only ${free.length} slot${free.length === 1 ? "" : "s"} free`, `Uploading the first ${free.length}.`);
    setBusy(picked.length);
    const results = await Promise.all(picked.map((f) => uploadToCloudinary(f)));
    setBusy(0);
    const next = [...slots];
    results.forEach((img, k) => img && (next[free[k]] = img));
    onChange({ main: next[0], extra: [next[1], next[2]] });
    const ok = results.filter(Boolean).length;
    if (ok) toast.success(`${ok} image${ok === 1 ? "" : "s"} uploaded`);
  }

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-600">Images *</span>
        <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
          <I name="upload" size={13} />
          {busy ? `Uploading ${busy}…` : "Upload several"}
          <input type="file" accept="image/*" multiple className="sr-only" disabled={!!busy} onChange={(e) => e.target.files?.length && bulk(e.target.files)} />
        </label>
      </div>
      <ImageUpload value={value.main} onChange={(main) => onChange({ ...value, main })} label="Main image" hint="Shown on the Deals page" className={`aspect-[16/9] w-full lg:aspect-[4/3] ${error ? "border-red-300" : ""}`} />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      <div className="mt-2 grid grid-cols-2 gap-2 max-lg:[&>*]:aspect-[16/9]">
        {[0, 1].map((i) => (
          <ImageUpload
            key={i}
            compact
            label={`Extra ${i + 1}`}
            value={value.extra[i]}
            onChange={(img) => onChange({ ...value, extra: (i === 0 ? [img, value.extra[1]] : [value.extra[0], img]) as Gallery["extra"] })}
            className="aspect-square w-full"
          />
        ))}
      </div>
    </div>
  );
}

/** Puts the gallery into a form submission. */
export function appendGallery(f: FormData, g: Gallery) {
  if (g.main) {
    f.set("image_url", g.main.url);
    f.set("image_public_id", g.main.publicId);
  }
  f.set("gallery", JSON.stringify(g.extra.filter(Boolean)));
}

export function galleryFrom(p?: { image_url?: string | null; image_public_id?: string | null; gallery?: { url: string; publicId: string }[] | null } | null): Gallery {
  const extra = (p?.gallery ?? []).slice(0, 2);
  return {
    main: p?.image_url ? { url: p.image_url, publicId: p.image_public_id ?? "" } : null,
    extra: [extra[0] ?? null, extra[1] ?? null],
  };
}
