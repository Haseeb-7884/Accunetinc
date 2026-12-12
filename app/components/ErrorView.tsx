"use client";

import Link from "next/link";
import { useEffect } from "react";
import I from "./ui/I";

/** Friendly error screen used by the error boundaries. Never shows technical details to visitors. */
export default function ErrorView({ error, retry, home = "/", compact = false }: { error: unknown; retry: () => void; home?: string; compact?: boolean }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";

  return (
    <div className={`mx-auto flex max-w-md flex-col items-center px-5 text-center ${compact ? "py-16" : "min-h-[70vh] justify-center pt-28 pb-16"}`}>
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-100">
        <I name="refresh" size={24} />
      </span>
      <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">Something didn&apos;t load</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">This is usually temporary. Please try again. If it keeps happening, contact us and we&apos;ll sort it out.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => retry()} className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand-700 px-4 text-sm font-bold text-white hover:bg-brand-800">
          <I name="refresh" />Try again
        </button>
        <Link href={home} className="inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">
          <I name="back" />Go back
        </Link>
      </div>
      {digest && <p className="mt-5 text-[11px] text-slate-400">Reference: {digest}</p>}
    </div>
  );
}
