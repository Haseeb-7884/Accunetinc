"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { clearDealsCache } from "../../actions/admin";
import { useToast } from "../../components/dashboard/useToast";
import I from "../../components/ui/I";

export default function SystemActions() {
  const router = useRouter();
  const [checking, startCheck] = useTransition();
  const [clearing, startClear] = useTransition();
  const [toast, show] = useToast();
  return (
    <div className="flex gap-2">
      <button
        onClick={() => startClear(async () => { const r = await clearDealsCache(); show(r.ok ? r.message ?? "Done" : r.error, !r.ok); })}
        disabled={clearing}
        className="inline-flex items-center justify-center gap-1.5 h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
      ><I name="refresh" />
        {clearing ? "Refreshing…" : "Refresh deals page"}
      </button>
      <button
        onClick={() => startCheck(() => { router.refresh(); show("Status re-checked"); })}
        disabled={checking}
        className="inline-flex items-center justify-center gap-1.5 h-10 rounded-lg bg-brand-700 px-4 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60"
      ><I name="refresh" />
        {checking ? "Checking…" : "Re-check status"}
      </button>
      {toast}
    </div>
  );
}
