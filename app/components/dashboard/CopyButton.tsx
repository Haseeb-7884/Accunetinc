"use client";

import { useState } from "react";
import { toast } from "../ui/toast";

export default function CopyButton({ text, label = "Copy link" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          toast.success("Copied to clipboard");
        } catch {
          return toast.error("Couldn't copy", "Select the text and copy it manually.");
        }
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-bold text-brand-700 transition hover:border-brand-600"
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}
