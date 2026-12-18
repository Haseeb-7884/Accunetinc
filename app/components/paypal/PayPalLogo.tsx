/** PayPal wordmark in PayPal's colours (used only to show PayPal is accepted). */
export default function PayPalLogo({ className = "text-base", light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={`inline-flex items-baseline font-extrabold italic tracking-tight ${className}`} aria-label="PayPal">
      <span aria-hidden style={{ color: light ? "#ffffff" : "#003087" }}>Pay</span>
      <span aria-hidden style={{ color: light ? "#7fd3ff" : "#009cde" }}>Pal</span>
    </span>
  );
}

/** "We accept PayPal and cards" line for pages that sell or quote a service. */
export function AcceptsPayPal({ light = false, text = "Pay securely with PayPal or any major card", className = "" }: { light?: boolean; text?: string; className?: string }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${light ? "text-white/70" : "text-slate-500"} ${className}`}>
      <span className={`inline-flex items-center rounded-md px-2 py-0.5 ${light ? "bg-white" : "bg-white ring-1 ring-slate-200"}`}>
        <PayPalLogo className="text-sm" />
      </span>
      <span>{text}</span>
    </p>
  );
}
