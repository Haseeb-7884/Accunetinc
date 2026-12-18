import Link from "next/link";
import type { ReactNode } from "react";

/** Blue title band used at the top of inner pages (help desk, tools, insights). */
export default function PageHero({
  eyebrow,
  title,
  text,
  crumbs,
  children,
  wide,
  aside,
}: {
  eyebrow: string;
  title: string;
  text?: string;
  crumbs: { href?: string; label: string }[];
  children?: ReactNode;
  /** Use the full width on large screens (service pages). */
  wide?: boolean;
  /** Optional card shown beside the text on large screens, so the band stays balanced. */
  aside?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-brand-700 text-white">
      <div className="bg-grid absolute inset-0" aria-hidden />
      <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-[radial-gradient(closest-side,rgba(10,159,227,0.45),transparent)]" aria-hidden />
      <div className={`relative pt-28 pb-14 sm:pt-36 sm:pb-20 ${wide ? "mx-auto w-full max-w-[1760px] px-5 sm:px-6 lg:px-10 2xl:px-16" : "mx-auto max-w-7xl px-5 sm:px-6 lg:px-8"}`}>
        <nav aria-label="Breadcrumb" className="animate-fade-up text-xs text-white/60">
          <ol className="flex flex-wrap items-center gap-1.5">
            {crumbs.map((c, i) => (
              <li key={c.label} className="flex items-center gap-1.5">
                {i > 0 && <span aria-hidden>/</span>}
                {c.href ? <Link href={c.href} className="hover:text-gold-400">{c.label}</Link> : <span className="text-white/85">{c.label}</span>}
              </li>
            ))}
          </ol>
        </nav>
        {aside ? (
          <div className="mt-5 grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] xl:gap-16">
            <div className="min-w-0">
              <p className="animate-fade-up text-xs font-bold uppercase tracking-[0.2em] text-gold-400">{eyebrow}</p>
              <h1 className="animate-fade-up mt-3 max-w-3xl text-[2rem] font-extrabold leading-[1.15] tracking-tight sm:text-5xl">{title}</h1>
              {text && <p className="animate-fade-up mt-4 max-w-2xl text-[15px] leading-relaxed text-white/80 sm:text-lg">{text}</p>}
              {children}
            </div>
            <div className="animate-fade-up hidden lg:block">{aside}</div>
          </div>
        ) : (
          <>
          <p className="animate-fade-up mt-5 text-xs font-bold uppercase tracking-[0.2em] text-gold-400">{eyebrow}</p>
          <h1 className="animate-fade-up mt-3 max-w-3xl text-[2rem] font-extrabold leading-[1.15] tracking-tight sm:text-5xl">{title}</h1>
          {text && <p className="animate-fade-up mt-4 max-w-2xl text-[15px] leading-relaxed text-white/80 sm:text-lg">{text}</p>}
          {children}
          </>
        )}
      </div>
    </section>
  );
}
