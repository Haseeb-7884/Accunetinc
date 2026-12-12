export default function UserChip({ name, email, role }: { name: string; email: string; role: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg px-2 py-1.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold-400 text-sm font-bold uppercase text-brand-950">{name.slice(0, 1)}</span>
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-sm font-semibold text-white">{name}</p>
        <p className="truncate text-xs text-slate-500" title={email}>{role} account</p>
      </div>
    </div>
  );
}
