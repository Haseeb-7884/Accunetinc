"use client";

import { useEffect, useRef, useState } from "react";
import I from "./I";

/**
 * Site-wide toasts and confirm popups. Call from any client component:
 *   toast.success("Saved")   toast.error("Couldn't save")   toast.info("Copied")
 *   if (await confirmDialog({ title: "Delete?", tone: "danger" })) { ... }
 * <Toaster /> is mounted once in the root layout.
 */
type Kind = "success" | "error" | "info" | "warning";
type Toast = { id: number; kind: Kind; title: string; text?: string };
type Confirm = { title: string; text?: string; confirmText?: string; cancelText?: string; tone?: "danger" | "primary"; resolve: (v: boolean) => void };

let nextId = 1;
const listeners = new Set<(t: Toast) => void>();
let confirmListener: ((c: Confirm) => void) | null = null;

function push(kind: Kind, title: string, text?: string) {
  const t = { id: nextId++, kind, title, text };
  listeners.forEach((l) => l(t));
}

export const toast = {
  success: (title: string, text?: string) => push("success", title, text),
  error: (title: string, text?: string) => push("error", title, text),
  info: (title: string, text?: string) => push("info", title, text),
  warning: (title: string, text?: string) => push("warning", title, text),
};

export function confirmDialog(opts: Omit<Confirm, "resolve">): Promise<boolean> {
  if (!confirmListener) return Promise.resolve(window.confirm(opts.title));
  return new Promise((resolve) => confirmListener?.({ ...opts, resolve }));
}

const styles: Record<Kind, { ring: string; icon: string; path: string }> = {
  success: { ring: "bg-green-500", icon: "text-green-600 bg-green-50", path: "M5 12l5 5L20 7" },
  error: { ring: "bg-red-500", icon: "text-red-600 bg-red-50", path: "M12 8v5M12 16.5h.01M10.3 3.9L2 18a2 2 0 001.7 3h16.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" },
  warning: { ring: "bg-amber-500", icon: "text-amber-600 bg-amber-50", path: "M12 8v5M12 16.5h.01M12 3a9 9 0 100 18 9 9 0 000-18z" },
  info: { ring: "bg-brand-600", icon: "text-brand-700 bg-brand-50", path: "M12 11v5M12 7.5h.01M12 3a9 9 0 100 18 9 9 0 000-18z" },
};

function ToastItem({ t, onClose }: { t: Toast; onClose: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const s = styles[t.kind];
  const close = () => {
    setLeaving(true);
    setTimeout(onClose, 180);
  };
  const start = () => (timer.current = setTimeout(close, t.kind === "error" ? 6000 : 4000));
  useEffect(() => {
    start();
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div
      role={t.kind === "error" ? "alert" : "status"}
      onMouseEnter={() => clearTimeout(timer.current)}
      onMouseLeave={start}
      className={`pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-xl bg-white p-3.5 pr-10 shadow-xl shadow-brand-950/10 ring-1 ring-slate-200 transition-all duration-200 ${leaving ? "translate-x-4 opacity-0" : "toast-in"}`}
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${s.ring}`} aria-hidden />
      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${s.icon}`}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={s.path} /></svg>
      </span>
      <div className="min-w-0 pt-1">
        <p className="text-sm font-semibold text-ink">{t.title}</p>
        {t.text && <p className="mt-0.5 text-sm text-slate-500">{t.text}</p>}
      </div>
      <button onClick={close} aria-label="Dismiss" className="absolute top-2.5 right-2.5 grid h-6 w-6 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>
  );
}

function ConfirmModal({ c, done }: { c: Confirm; done: (v: boolean) => void }) {
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ok.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && done(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done]);
  const danger = c.tone === "danger";
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
      <button className="absolute inset-0 bg-brand-950/45 backdrop-blur-sm backdrop-fade" aria-label="Cancel" onClick={() => done(false)} />
      <div className="dialog-in relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <span className={`grid h-11 w-11 place-items-center rounded-full ${danger ? "bg-red-50 text-red-600" : "bg-brand-50 text-brand-700"}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d={danger ? styles.error.path : styles.info.path} />
          </svg>
        </span>
        <h2 id="confirm-title" className="mt-4 text-lg font-bold text-ink">{c.title}</h2>
        {c.text && <p className="mt-1 text-sm text-slate-500">{c.text}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={() => done(false)} className="inline-flex items-center justify-center gap-1.5 h-10 rounded-lg px-4 text-sm font-semibold text-slate-600 hover:bg-slate-100"><I name="x" />{c.cancelText ?? "Cancel"}</button>
          <button ref={ok} onClick={() => done(true)} className={`inline-flex items-center justify-center gap-1.5 h-10 rounded-lg px-4 text-sm font-bold text-white transition-colors ${danger ? "bg-red-600 hover:bg-red-700" : "bg-brand-700 hover:bg-brand-800"}`}><I name="check" />
            {c.confirmText ?? "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  useEffect(() => {
    const add = (t: Toast) => setItems((list) => [...list.slice(-3), t]);
    listeners.add(add);
    confirmListener = setConfirm;
    return () => {
      listeners.delete(add);
      confirmListener = null;
    };
  }, []);
  return (
    <>
      <div aria-live="polite" className="pointer-events-none fixed right-4 bottom-4 left-4 z-[95] flex flex-col items-end gap-2 sm:left-auto sm:w-96">
        {items.map((t) => (
          <ToastItem key={t.id} t={t} onClose={() => setItems((list) => list.filter((x) => x.id !== t.id))} />
        ))}
      </div>
      {confirm && (
        <ConfirmModal
          c={confirm}
          done={(v) => {
            confirm.resolve(v);
            setConfirm(null);
          }}
        />
      )}
    </>
  );
}
