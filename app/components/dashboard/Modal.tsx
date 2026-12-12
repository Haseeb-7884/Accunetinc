"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Wide dashboard modal. On large screens it always fits the window height (no scrolling):
 * forms inside use multi-column grids instead of growing taller.
 */
export default function Modal({ title, text, onClose, children, footer, width = "max-w-5xl" }: { title: string; text?: string; onClose: () => void; children: ReactNode; footer?: ReactNode; width?: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-x-0 top-0 z-[80] flex h-dvh items-center justify-center p-2 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button className="backdrop-fade absolute inset-0 bg-brand-950/45 backdrop-blur-sm" aria-label="Close" onClick={onClose} />
      <div className={`dialog-in relative flex max-h-[calc(100dvh-1rem)] w-full ${width} flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-2rem)]`}>
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h2 id="modal-title" className="text-lg font-bold text-ink">{title}</h2>
            {text && <p className="text-sm text-slate-500">{text}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {/* Scrolls only on small screens; on desktop the content is laid out to fit. */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5 lg:overflow-visible">{children}</div>
        {footer && <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-3.5 max-sm:[&>*]:min-w-[8rem] max-sm:[&>*]:flex-1 [&>*]:justify-center">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export const modalInput = "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100";
export const modalLabel = "mb-1 block text-xs font-semibold text-slate-600";
export const btnPrimary = "inline-flex h-10 items-center gap-2 rounded-lg bg-brand-700 px-4 text-sm font-bold text-white transition-colors hover:bg-brand-800 disabled:opacity-60";
export const btnGhost = "inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-sm font-semibold text-slate-600 hover:bg-slate-100";
export const btnCancel = "inline-flex h-10 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-600 transition-colors hover:border-red-600 hover:bg-red-600 hover:text-white";

export function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={btnPrimary}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
      {children}
    </button>
  );
}

export function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-xs text-red-600">{msg}</p> : null;
}
