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
];

// Extra links only in the phone menu.
const mobileExtra = [
  { href: "/help-desk", label: "Help desk" },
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
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => mq.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onMq);
    return () => {
      document.body.style.overflow = "";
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

        <Link
          href="/help-desk"
          className="hidden rounded-md bg-gold-500 px-5 py-2.5 text-[13px] font-bold uppercase tracking-wider text-brand-900 transition hover:bg-gold-400 lg:inline-block"
        >
          Get support
        </Link>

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
      <div
        id="mobile-menu"
        className={`fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto bg-brand-800 sm:top-20 lg:hidden ${
          open ? "block" : "hidden"
        }`}
      >
        <ul className="flex flex-col px-5 pt-4 sm:px-6">
          {[...links, ...mobileExtra].map((l) => (
            <li key={l.href} className="border-b border-white/10">
              <Link
                href={l.href}
                tabIndex={open ? 0 : -1}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between py-4 text-lg font-semibold text-white"
              >
                {l.label}
                <span className="text-gold-500" aria-hidden>→</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="px-5 pt-8 sm:px-6">
          <Link
            href="/help-desk"
            tabIndex={open ? 0 : -1}
            onClick={() => setOpen(false)}
            className="block rounded-md bg-gold-500 py-4 text-center font-bold text-brand-900"
          >
            Get support
          </Link>
          <p className="mt-6 text-center text-sm text-white/60">info@accunetinc.net</p>
        </div>
      </div>
    </>
  );
}
