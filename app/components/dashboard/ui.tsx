import Link from "next/link";
import type { ReactNode } from "react";

export function PageTitle({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
        {text && <p className="mt-1 text-sm text-slate-500">{text}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2 self-start sm:self-auto">{action}</div>}
    </div>
  );
}

const statIcons: Record<string, ReactNode> = {
  ticket: <path d="M4 5h16v10H8l-4 4V5zM8 9h8M8 12h5" />,
  mail: <path d="M4 6h16v12H4zM4 7l8 6 8-6" />,
  cart: <path d="M3 4h2l2.5 11h11L21 7H6.2M10 20h.01M18 20h.01" />,
  review: <path d="M9 12l2 2 4-4M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z" />,
  click: <path d="M9 9l11 4-5 2-2 5zM4 4l2.5 2.5M4 12h3M12 4v3" />,
  money: <path d="M12 3v18M17 7H9.5a3 3 0 000 6h5a3 3 0 010 6H6" />,
  chart: <path d="M4 19V5M4 19h16M8 15l4-4 3 3 5-6" />,
  box: <path d="M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8" />,
};

export function StatCard({ label, value, hint, href, tone = "default", icon }: { label: string; value: ReactNode; hint?: string; href?: string; tone?: "default" | "gold" | "blue"; icon?: keyof typeof statIcons }) {
  const toneClass =
    tone === "blue"
      ? "bg-gradient-to-br from-brand-700 to-brand-800 text-white"
      : tone === "gold"
        ? "bg-gradient-to-br from-gold-400 to-gold-500 text-brand-900"
        : "bg-white ring-1 ring-slate-200/80 shadow-sm shadow-slate-200/50";
  const iconClass = tone === "blue" ? "bg-white/15 text-white" : tone === "gold" ? "bg-brand-900/10 text-brand-900" : "bg-brand-50 text-brand-700";
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className={`text-xs font-bold uppercase tracking-wider ${tone === "default" ? "text-slate-500" : "opacity-80"}`}>{label}</p>
        {icon && (
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${iconClass}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{statIcons[icon]}</svg>
          </span>
        )}
      </div>
      <p className="mt-1 text-3xl font-extrabold tracking-tight">{value}</p>
      {hint && <p className={`mt-1 text-xs ${tone === "default" ? "text-slate-500" : "opacity-80"}`}>{hint}</p>}
      {href && <p className={`mt-3 text-xs font-bold ${tone === "default" ? "text-brand-700" : ""}`}>View <span aria-hidden>→</span></p>}
    </>
  );
  const cls = `block rounded-2xl p-5 transition ${toneClass} ${href ? "hover:-translate-y-0.5 hover:shadow-lg" : ""}`;
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function Panel({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl bg-white shadow-sm shadow-slate-200/50 ring-1 ring-slate-200/80 ${className}`}>
      {title && (
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-bold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="px-6 py-14 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-700" aria-hidden>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 13h4l2 3h4l2-3h4M5 5h14l1 8v6H4v-6z" /></svg>
      </div>
      <p className="mt-4 font-semibold">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Filter pills that keep the other query params. */
export function Tabs({ items, active, base, param, params }: { items: { value: string; label: string; count?: number }[]; active: string; base: string; param: string; params: Record<string, string | undefined> }) {
  return (
    <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
      {items.map((t) => {
        const q = new URLSearchParams(Object.entries({ ...params, [param]: t.value || undefined }).filter((e): e is [string, string] => Boolean(e[1])));
        const href = `${base}${q.size ? `?${q}` : ""}`;
        const on = active === t.value;
        return (
          <Link
            key={t.value || "all"}
            href={href}
            scroll={false}
            className={`flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${on ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-700"}`}
          >
            {t.label}
            {t.count !== undefined && <span className={`rounded-full px-1.5 text-[11px] ${on ? "bg-white/20" : "bg-slate-100"}`}>{t.count}</span>}
          </Link>
        );
      })}
    </div>
  );
}

export function SetupNotice() {
  return (
    <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 ring-1 ring-slate-200">
      <h1 className="text-2xl font-extrabold">Connect the database to continue</h1>
      <p className="mt-3 text-slate-600">The dashboards need Supabase. Until it&apos;s connected, website forms keep working by email.</p>
      <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm text-slate-700">
        <li>Fill in the Supabase and Cloudinary keys in <code className="rounded bg-slate-100 px-1">.env.local</code>.</li>
        <li>Run <code className="rounded bg-slate-100 px-1">supabase/schema.sql</code> in the Supabase SQL editor.</li>
        <li>Create your user and make it admin (last lines of the schema file).</li>
        <li>Restart the dev server. Full steps are in <code className="rounded bg-slate-100 px-1">SETUP.md</code>.</li>
      </ol>
    </div>
  );
}

export function Skeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />)}
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-slate-200/60" />
    </div>
  );
}
