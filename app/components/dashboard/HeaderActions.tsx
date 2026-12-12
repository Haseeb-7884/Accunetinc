"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { changePassword, signOut, type AuthResult } from "../../actions/auth";
import { timeAgo } from "../../lib/format";
import { toast } from "../ui/toast";
import I from "../ui/I";

export type Notice = { id: string; title: string; text: string; href: string; at: string; tone?: "blue" | "gold" | "green" | "red" };

const headerBtn = "inline-flex h-9 items-center gap-2 rounded-lg px-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink";
const SEEN_KEY = "accunet-notices-seen";
const toneDot = { blue: "bg-sky-500", gold: "bg-gold-500", green: "bg-green-500", red: "bg-red-500" };

/** Closes a dropdown when clicking outside it or pressing Escape. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && close();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
  return ref;
}

export default function HeaderActions({ name, email, role, notices, extraLinks = [] }: { name: string; email: string; role: string; notices: Notice[]; extraLinks?: { href: string; label: string; icon: "server" }[] }) {
  const [menu, setMenu] = useState<"bell" | "account" | null>(null);
  const [pwOpen, setPwOpen] = useState(false);
  const [seen, setSeen] = useState(""); // ISO time the bell was last opened
  const close = () => setMenu(null);
  const bellRef = useDismiss(menu === "bell", close);
  const accRef = useDismiss(menu === "account", close);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads browser storage once after hydration
    setSeen(localStorage.getItem(SEEN_KEY) ?? "");
  }, []);
  const unread = notices.filter((n) => !seen || n.at > seen).length;

  function openBell() {
    setMenu(menu === "bell" ? null : "bell");
    const now = new Date().toISOString();
    localStorage.setItem(SEEN_KEY, now);
    setTimeout(() => setSeen(now), 1500); // keep the "new" dots visible briefly
  }

  return (
    <div className="flex items-center gap-1 sm:gap-1.5">
      {extraLinks.map((l) => (
        <Link key={l.href} href={l.href} className={headerBtn}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01" /></svg>
          <span className="hidden lg:inline">{l.label}</span>
        </Link>
      ))}
      <Link href="/" className={headerBtn}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" /></svg>
        <span className="hidden lg:inline">Website</span>
      </Link>
      <span className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" aria-hidden />

      {/* Notifications */}
      <div ref={bellRef} className="relative">
        <button
          type="button"
          onClick={openBell}
          aria-label={`Notifications${unread ? `, ${unread} new` : ""}`}
          aria-expanded={menu === "bell"}
          className="relative grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0" />
          </svg>
          {unread > 0 && (
            <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">{unread > 9 ? "9+" : unread}</span>
          )}
        </button>
        {menu === "bell" && (
          <div className="fixed inset-x-3 top-[4.5rem] z-40 overflow-hidden sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-[22rem] rounded-xl bg-white shadow-2xl shadow-brand-950/15 ring-1 ring-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <p className="font-bold">Notifications</p>
              <span className="text-xs text-slate-400">{notices.length} recent</span>
            </div>
            {notices.length ? (
              <ul className="max-h-[60dvh] divide-y sm:max-h-96 divide-slate-100 overflow-y-auto">
                {notices.map((n) => (
                  <li key={n.id}>
                    <Link href={n.href} onClick={close} className="flex gap-3 px-4 py-3 transition hover:bg-slate-50">
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${toneDot[n.tone ?? "blue"]}`} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold">{n.title}</span>
                          {(!seen || n.at > seen) && <span className="rounded bg-sky-500/10 px-1 text-[10px] font-bold text-sky-600">NEW</span>}
                        </span>
                        <span className="block truncate text-xs text-slate-500">{n.text}</span>
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-400">{timeAgo(n.at)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-10 text-center text-sm text-slate-500">You&apos;re all caught up.</p>
            )}
          </div>
        )}
      </div>

      {/* Account menu */}
      <div ref={accRef} className="relative">
        <button
          type="button"
          onClick={() => setMenu(menu === "account" ? null : "account")}
          aria-expanded={menu === "account"}
          aria-label="Account menu"
          className="flex h-9 items-center gap-2 rounded-lg pr-1.5 pl-1 transition-colors hover:bg-slate-100"
        >
          <span className="grid h-7 w-7 place-items-center rounded-full bg-gold-400 text-xs font-bold uppercase text-brand-950">{name.slice(0, 1)}</span>
          <span className="hidden max-w-32 truncate text-sm font-medium text-ink md:block">{name}</span>
          <svg className="hidden text-slate-400 md:block" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M6 9l6 6 6-6" /></svg>
        </button>
        {menu === "account" && (
          <div className="fixed inset-x-3 top-[4.5rem] z-40 overflow-hidden sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-64 rounded-xl bg-white shadow-2xl shadow-brand-950/15 ring-1 ring-slate-200">
            <div className="border-b border-slate-100 px-4 py-3">
              <p className="truncate text-sm font-bold">{name}</p>
              <p className="truncate text-xs text-slate-500">{role} · {email}</p>
            </div>
            <div className="p-1.5">
              <button type="button" onClick={() => { close(); setPwOpen(true); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" /></svg>
                Change password
              </button>
              <Link href="/" onClick={close} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 md:hidden">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" /></svg>
                View website
              </Link>
              <form action={signOut} onSubmit={() => toast.info("Logging out…")}>
                <button type="submit" className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 17l5-5-5-5M15 12H3" /></svg>
                  Log out
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      <form action={signOut} onSubmit={() => toast.info("Logging out…")} className="hidden sm:block">
        <button type="submit" className="ml-1 inline-flex h-9 items-center gap-2 rounded-lg bg-red-600 px-3.5 text-sm font-semibold text-white shadow-sm shadow-red-600/20 transition-all duration-200 hover:-translate-y-px hover:bg-red-700 hover:shadow-md hover:shadow-red-600/30 active:translate-y-0">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden><path d="M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 17l5-5-5-5M15 12H3" /></svg>
          Log out
        </button>
      </form>

      {/* Portal: the blurred header would otherwise trap the fixed overlay inside it */}
      {pwOpen && createPortal(<PasswordDialog onClose={() => setPwOpen(false)} />, document.body)}
    </div>
  );
}

function PasswordDialog({ onClose }: { onClose: () => void }) {
  const [state, action, pending] = useActionState<AuthResult, FormData>(changePassword, {});
  useEffect(() => {
    if (state.message) toast.success("Password changed", "Use your new password next time you sign in.");
    if (state.error) toast.error("Couldn't change password", state.error);
  }, [state]);
  const input = "w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-base outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-100 sm:text-sm";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="Change password">
      <button className="absolute inset-0 bg-brand-950/45 backdrop-blur-sm" aria-label="Close" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold">Change password</h2>
            <p className="text-sm text-slate-500">Use at least 8 characters.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-md text-slate-500 hover:bg-slate-100"><I name="x" size={18} /></button>
        </div>
        {state.message ? (
          <div className="mt-6 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-green-100 text-xl text-green-600">✓</div>
            <p className="mt-3 font-semibold">{state.message}</p>
            <button onClick={onClose} className="inline-flex items-center justify-center gap-1.5 mt-5 rounded-md bg-brand-700 px-5 py-2.5 text-sm font-bold text-white"><I name="check" />Done</button>
          </div>
        ) : (
          <form action={action} className="mt-5 space-y-3">
            <label className="block text-sm font-medium">Current password<input name="current" type="password" autoComplete="current-password" required className={`${input} mt-1`} /></label>
            <label className="block text-sm font-medium">New password<input name="password" type="password" autoComplete="new-password" minLength={8} required className={`${input} mt-1`} /></label>
            <label className="block text-sm font-medium">Confirm new password<input name="confirm" type="password" autoComplete="new-password" minLength={8} required className={`${input} mt-1`} /></label>
            {state.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="inline-flex items-center justify-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:border-red-600 hover:bg-red-600 hover:text-white"><I name="x" />Cancel</button>
              <button type="submit" disabled={pending} className="inline-flex items-center justify-center gap-1.5 rounded-md bg-brand-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60"><I name="check" />{pending ? "Saving…" : "Update password"}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
