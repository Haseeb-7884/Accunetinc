"use client";

import Image from "next/image";
import { useState } from "react";
import { signUpload } from "../../actions/vendor";
import { cldImage } from "../../lib/cloudinary";
import { toast } from "../ui/toast";
import I from "../ui/I";

export type UploadedImage = { url: string; publicId: string } | null;

/** Signed direct upload to Cloudinary. Resolves with the image, or null after showing an error toast. */
export async function uploadToCloudinary(file: File, onProgress?: (pct: number) => void): Promise<UploadedImage> {
  const fail = (msg: string) => {
    toast.error("Image not uploaded", msg);
    return null;
  };
  if (!file.type.startsWith("image/")) return fail(`${file.name} isn't an image.`);
  if (file.size > 5 * 1024 * 1024) return fail(`${file.name} is over 5 MB.`);
  const sig = await signUpload();
  if (!sig.ok) return fail(sig.error);
  const body = new FormData();
  body.append("file", file);
  body.append("api_key", sig.apiKey);
  body.append("timestamp", String(sig.timestamp));
  body.append("folder", sig.folder);
  body.append("signature", sig.signature);
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest(); // XHR reports upload progress; fetch doesn't
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.max(1, Math.round((e.loaded / e.total) * 100)));
    xhr.onload = () => {
      const res = JSON.parse(xhr.responseText || "{}");
      if (xhr.status >= 200 && xhr.status < 300) resolve({ url: res.secure_url, publicId: res.public_id });
      else resolve(fail(res.error?.message ?? "Upload failed. Please try again."));
    };
    xhr.onerror = () => resolve(fail("Check your connection and try again."));
    xhr.send(body);
  });
}

/** One image slot: click or drop to upload, with a progress bar. */
export default function ImageUpload({ value, onChange, className = "", label = "Upload image", hint = "PNG or JPG, up to 5 MB", compact = false }: { value: UploadedImage; onChange: (v: UploadedImage) => void; className?: string; label?: string; hint?: string; compact?: boolean }) {
  const [progress, setProgress] = useState(0);

  async function upload(file: File) {
    setProgress(1);
    const img = await uploadToCloudinary(file, setProgress);
    setProgress(0);
    if (img) {
      onChange(img);
      toast.success("Image uploaded");
    }
  }

  return (
    <div
      className={`relative overflow-hidden rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 transition hover:border-brand-600 ${className}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const f = e.dataTransfer.files?.[0];
        if (f) upload(f);
      }}
    >
      {value ? (
        <>
          <Image src={cldImage(value.url, 600) ?? value.url} alt="" fill sizes="320px" className="object-contain p-1.5" unoptimized />
          <button type="button" onClick={() => onChange(null)} aria-label="Remove image" className="absolute top-1.5 right-1.5 grid h-7 w-7 place-items-center rounded-md bg-white/95 text-red-600 shadow ring-1 ring-slate-200 hover:bg-red-50">
            <I name="trash" size={14} />
          </button>
        </>
      ) : (
        <label className="flex h-full cursor-pointer flex-col items-center justify-center gap-1 p-2 text-center text-slate-500 hover:text-brand-700">
          <I name="upload" size={compact ? 18 : 24} />
          <span className={`font-semibold ${compact ? "text-[11px]" : "text-sm"}`}>{progress ? `${progress}%` : label}</span>
          {!compact && <span className="text-xs text-slate-400">{hint}</span>}
          <input type="file" accept="image/*" className="sr-only" disabled={!!progress} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
      )}
      {!!progress && <span className="absolute inset-x-0 bottom-0 h-1 bg-brand-600 transition-all" style={{ width: `${progress}%` }} />}
    </div>
  );
}
