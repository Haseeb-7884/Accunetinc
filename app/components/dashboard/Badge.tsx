const tones: Record<string, string> = {
  // submissions
  new: "bg-sky-500/10 text-sky-600 ring-sky-500/20",
  in_progress: "bg-gold-500/15 text-gold-600 ring-gold-500/30",
  waiting: "bg-purple-500/10 text-purple-600 ring-purple-500/20",
  resolved: "bg-green-500/10 text-green-700 ring-green-500/20",
  closed: "bg-slate-500/10 text-slate-600 ring-slate-500/20",
  cancelled: "bg-red-500/10 text-red-600 ring-red-500/20",
  // vendors / products / sales
  pending: "bg-gold-500/15 text-gold-600 ring-gold-500/30",
  approved: "bg-green-500/10 text-green-700 ring-green-500/20",
  active: "bg-green-500/10 text-green-700 ring-green-500/20",
  paid: "bg-brand-100 text-brand-700 ring-brand-700/20",
  rejected: "bg-red-500/10 text-red-600 ring-red-500/20",
  suspended: "bg-red-500/10 text-red-600 ring-red-500/20",
  draft: "bg-slate-500/10 text-slate-600 ring-slate-500/20",
  archived: "bg-slate-500/10 text-slate-500 ring-slate-500/20",
  unpaid: "bg-red-500/10 text-red-600 ring-red-500/20",
  refunded: "bg-slate-500/10 text-slate-600 ring-slate-500/20",
  // priorities / types
  Urgent: "bg-red-500/10 text-red-600 ring-red-500/20",
  High: "bg-orange-500/10 text-orange-600 ring-orange-500/20",
  Normal: "bg-slate-500/10 text-slate-600 ring-slate-500/20",
  Low: "bg-slate-500/5 text-slate-500 ring-slate-500/10",
  contact: "bg-brand-100 text-brand-700 ring-brand-700/15",
  ticket: "bg-sky-500/10 text-sky-600 ring-sky-500/20",
  booking: "bg-gold-500/15 text-gold-600 ring-gold-500/30",
};

export const label = (v: string) => v.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export default function Badge({ value, className = "" }: { value: string; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset ${tones[value] ?? tones.closed} ${className}`}>
      {label(value)}
    </span>
  );
}
