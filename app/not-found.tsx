import Link from "next/link";
import type { Metadata } from "next";
import I from "./components/ui/I";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[75vh] max-w-lg flex-col items-center justify-center px-5 pt-28 pb-16 text-center">
      <p className="text-6xl font-extrabold tracking-tight text-brand-700">404</p>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">We couldn&apos;t find that page</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">The link may be old or mistyped. These are good places to start:</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/" className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand-700 px-4 text-sm font-bold text-white hover:bg-brand-800"><I name="back" />Home</Link>
        <Link href="/help-desk" className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">Help desk</Link>
        <Link href="/book" className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">Book support</Link>
        <Link href="/deals" className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">Deals</Link>
      </div>
    </main>
  );
}
