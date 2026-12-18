import type { ReactNode } from "react";

export const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-base text-ink placeholder:text-slate-400 outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-100 sm:text-sm";

export function Field({
  label,
  htmlFor,
  error,
  hint,
  className = "",
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">{label}</label>
      {children}
      {error ? <p className="mt-1.5 text-xs text-red-600">{error}</p> : hint ? <p className="mt-1.5 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

/** Hidden field that only bots fill in. */
export const Honeypot = () => <input type="text" name="website_hp" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />;

export function FormAlert({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{children}</p>;
}

export function SuccessCard({ title, children, action, wide }: { title: string; children: ReactNode; action?: ReactNode; wide?: boolean }) {
  return (
    <div className="rounded-2xl bg-white p-6 text-center shadow-xl shadow-brand-950/10 ring-1 ring-slate-200 sm:p-10">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green-100 text-2xl text-green-600">✓</div>
      <h2 className="mt-5 text-xl font-bold">{title}</h2>
      <div className={`mx-auto mt-3 text-sm text-slate-600 ${wide ? "max-w-2xl" : "max-w-md"}`}>{children}</div>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
