"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import Logo from "../Logo";
import { toast } from "../ui/toast";

const icons: Record<string, ReactNode> = {
  home: <path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" />,
  inbox: <path d="M4 13h4l2 3h4l2-3h4M5 5h14l1 8v6H4v-6z" />,
  vendors: <path d="M3 21V9l9-6 9 6v12M9 21v-6h6v6" />,
  products: <path d="M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8" />,
  sales: <path d="M4 19V5M4 19h16M8 15l4-4 3 3 5-6" />,
  profile: <path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0" />,
  site: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" />,
  deals: <path d="M20 12l-8 8-9-9V3h8l9 9zM7.5 7.5h.01" />,
  percent: <path d="M19 5L5 19M7 9a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z" />,
  server: <path d="M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01" />,
  grid: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />,
};

export type NavItem = { href: string; label: string; icon: keyof typeof icons; badge?: number; hint?: string; group?: string };

function Icon({ name, className = "" }: { name: keyof typeof icons; className?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      {icons[name]}
    </svg>
  );
}

export default function DashboardShell({ title, nav, user, actions, children }: { title: string; nav: NavItem[]; user: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === "/admin" || href === "/vendor" ? path === href : path.startsWith(href));
  const current = nav.find((n) => isActive(n.href));

  // Close the phone drawer on navigation and Escape.
  const [lastPath, setLastPath] = useState(path);
  if (lastPath !== path) {
    setLastPath(path);
    setOpen(false);
  }
  // One-time messages after signing in or setting a password
  useEffect(() => {
    if (sessionStorage.getItem("accunet-signin")) toast.success("Signed in", "Welcome back to your dashboard.");
    if (sessionStorage.getItem("accunet-pw")) toast.success("Password saved", "You're all set.");
    sessionStorage.removeItem("accunet-signin");
    sessionStorage.removeItem("accunet-pw");
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const groups = nav.filter((n) => n.group !== "hidden").reduce<{ name: string; items: NavItem[] }[]>((acc, n) => {
    const name = n.group ?? "";
    const g = acc.find((x) => x.name === name);
    if (g) g.items.push(n);
    else acc.push({ name, items: [n] });
    return acc;
  }, []);

  const sidebar = (
    <div className="flex h-full min-h-0 flex-col border-r border-white/5 bg-brand-950">
      {/* Brand */}
      <div className="flex shrink-0 items-center border-b border-white/[0.07] py-3.5 pr-14 pl-5 lg:h-16 lg:py-0 lg:pr-5">
        <Link href={title === "Admin" ? "/admin" : "/vendor"} className="flex min-w-0 flex-col items-start gap-1.5 lg:flex-row lg:items-center lg:gap-2.5" aria-label={`Accunet ${title} home`}>
          <Logo size="sm" />
          <span className="rounded-md bg-gold-400/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-400 ring-1 ring-gold-400/30">{title}</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label={`${title} menu`}>
        {groups.map((g, gi) => (
          <div key={g.name || "main"} className={gi ? "mt-6" : ""}>
            {g.name && <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{g.name}</p>}
            <ul className="space-y-0.5">
              {g.items.map((n) => {
                const active = isActive(n.href);
                return (
                  <li key={n.href}>
                    <Link
                      href={n.href}
                      title={n.hint}
                      aria-current={active ? "page" : undefined}
                      className={`relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                        active ? "bg-white/[0.08] text-white" : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                      }`}
                    >
                      {active && <span className="absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-gold-400" aria-hidden />}
                      <Icon name={n.icon} className={active ? "text-gold-400" : ""} />
                      <span className="flex-1 truncate">{n.label}</span>
                      {!!n.badge && (
                        <span className="min-w-5 rounded-md bg-gold-500/90 px-1.5 text-center text-[11px] leading-5 font-bold text-brand-950">{n.badge > 99 ? "99+" : n.badge}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t border-white/[0.07] px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {user ?? (
          <Link href="/" className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-400 transition-colors hover:bg-white/[0.04] hover:text-white">
            <Icon name="site" />
            Back to website
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-1 bg-[#f4f6fb]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 lg:block">{sidebar}</aside>

      {/* Phone drawer */}
      {open && (
        <div className="fixed inset-x-0 top-0 z-50 h-dvh lg:hidden">
          <button aria-label="Close menu" className="absolute inset-0 bg-brand-950/60" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-60 max-w-[80%] shadow-2xl">
            <button aria-label="Close menu" onClick={() => setOpen(false)} className="absolute top-3.5 right-3 z-10 grid h-9 w-9 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="flex h-16 w-full items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button aria-label="Open menu" onClick={() => setOpen(true)} className="-ml-1 grid h-10 w-10 place-items-center rounded-lg text-brand-800 hover:bg-slate-100 lg:hidden">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
            <nav aria-label="Breadcrumb" className="min-w-0 flex-1 text-sm">
              <span className="text-slate-400">{title}</span>
              {current && (
                <>
                  <span className="mx-2 text-slate-300">/</span>
                  <span className="font-semibold text-ink">{current.label}</span>
                </>
              )}
            </nav>
            {actions ?? (
              <Link href="/" className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-brand-600 hover:text-brand-700 sm:flex">
                <Icon name="site" className="h-4 w-4" />
                Website
              </Link>
            )}
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
