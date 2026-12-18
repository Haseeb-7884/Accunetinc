"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "./Logo";

// Shown in the desktop bar and the phone menu.
const links = [
  { href: "/#services", label: "Services" },
  { href: "/#it-tools", label: "IT Tools" },
  { href: "/#remote-support", label: "Remote support" },
  { href: "/deals", label: "Deals" },
  { href: "/insights", label: "Insights" },
  { href: "/faq", label: "FAQs" },
];

// Extra links only in the phone menu.
const mobileExtra = [
  { href: "/help-desk", label: "Help desk" },
  { href: "/tools/website-check", label: "Website checker" },
  { href: "/tools/email-check", label: "Email setup checker" },
  { href: "/tools/cloud-check", label: "Cloud hosting checker" },
  { href: "/tools/system-check", label: "System check" },
  { href: "/#about", label: "About" },
  { href: "/partners", label: "Become a vendor" },
  { href: "/#contact", label: "Contact" },
  { href: "/login", label: "Partner login" },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const pathname = usePathname();

  // Close the phone menu whenever the page changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
    setActive("");
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(`/#${e.target.id}`);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    // Highlight the section in view (home page only).
    links.forEach((l) => {
      const id = l.href.split("#")[1];
      const el = id && document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [pathname]);

  const isActive = (href: string) => (href.includes("#") ? active === href : pathname.startsWith(href));

  // Lock page scroll while the phone menu is open; close it on Escape or when the screen gets wide.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    document.documentElement.style.overflow = open ? "hidden" : "";
    document.documentElement.classList.toggle("menu-open", open); // hides the chat bubble over the menu buttons
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => mq.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onMq);
    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
      document.documentElement.classList.remove("menu-open");
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onMq);
    };
  }, [open]);

  return (
    <>
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-300 ${
        scrolled || open ? "bg-brand-800 shadow-lg shadow-brand-950/25" : "bg-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:h-20 sm:px-6 lg:px-8" aria-label="Main">
        <Link href="/" aria-label="Accunet Inc. home" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className={`rounded-md px-3 py-2 text-[13px] xl:px-4 font-semibold uppercase tracking-wider transition ${
                  isActive(l.href) ? "text-gold-500" : "text-white/85 hover:text-white"
                }`}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-2 lg:flex">
          <Link
            href="/track"
            title="Track my request"
            aria-label="Track my request"
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2.5 text-[13px] font-bold uppercase tracking-wider ring-1 transition ${
              pathname.startsWith("/track") ? "text-gold-500 ring-gold-500/60" : "text-white ring-white/30 hover:bg-white/10 hover:ring-white/60"
            }`}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4" />
            </svg>
            <span className="hidden xl:inline">Track request</span>
          </Link>
          <Link
            href="/help-desk"
            className="rounded-md bg-gold-500 px-5 py-2.5 text-[13px] font-bold uppercase tracking-wider text-brand-900 transition hover:bg-gold-400"
          >
            Get support
          </Link>
        </div>

        <button
          type="button"
          className="-mr-2 grid h-11 w-11 place-items-center rounded-md text-white lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </nav>
    </header>

      {/* Sits outside the header: the header's backdrop blur would otherwise trap this fixed panel inside it. */}
      {/* Height is the *visible* screen (dvh) minus the bar, so the browser's own toolbars can
          never cover the last items; the panel scrolls on its own and keeps the page still. */}
      <div
        id="mobile-menu"
        className={`fixed inset-x-0 top-16 z-40 h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain bg-brand-800 sm:top-20 sm:h-[calc(100dvh-5rem)] lg:hidden ${
          open ? "block" : "hidden"
        }`}
      >
        <div className="mx-auto flex min-h-full max-w-xl flex-col px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:px-6">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href} className="border-b border-white/10">
                <Link
                  href={l.href}
                  tabIndex={open ? 0 : -1}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between py-2 text-[15px] font-semibold [@media(min-height:740px)]:py-2.5 [@media(min-height:800px)]:py-3 [@media(min-height:800px)]:text-lg ${
                    isActive(l.href) ? "text-gold-500" : "text-white"
                  }`}
                >
                  {l.label}
                  <span className="text-gold-500" aria-hidden>→</span>
                </Link>
              </li>
            ))}
          </ul>

          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.2em] text-white/50">More</p>
          <ul className="mt-2 grid grid-cols-2 gap-2">
            {mobileExtra.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  tabIndex={open ? 0 : -1}
                  onClick={() => setOpen(false)}
                  className="flex h-9 items-center rounded-lg bg-white/5 px-3 text-sm font-medium [@media(min-height:740px)]:h-10 text-white/90 ring-1 ring-white/10 hover:bg-white/10"
                >
                  <span className="truncate">{l.label}</span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
            <Link
              href="/track"
              tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)}
              className="flex items-center justify-center rounded-md px-2 py-3 text-center text-sm font-bold text-white ring-1 ring-white/40"
            >
              Track my request
            </Link>
            <Link
              href="/help-desk"
              tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)}
              className="flex items-center justify-center rounded-md bg-gold-500 px-2 py-3 text-center text-sm font-bold text-brand-900"
            >
              Get support
            </Link>
            <p className="col-span-2 mt-1 text-center text-xs text-white/60">info@accunetinc.net</p>
          </div>
        </div>
      </div>
    </>
  );
}
