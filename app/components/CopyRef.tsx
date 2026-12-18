"use client";

import { useState } from "react";
import I from "./ui/I";

/** A booking / ticket number with a copy button. */
export default function CopyRef({ value, className = "" }: { value: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const t = document.createElement("textarea");
      t.value = value;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <span className={`inline-flex items-center gap-1 rounded-lg bg-brand-50 py-1 pr-1 pl-2.5 align-middle ring-1 ring-brand-100 ${className}`}>
      <span className="font-mono font-bold text-brand-700">{value}</span>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Copied" : `Copy ${value}`}
        title={copied ? "Copied" : "Copy"}
        className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-bold transition ${copied ? "bg-green-600 text-white" : "bg-white text-brand-700 ring-1 ring-brand-100 hover:bg-brand-700 hover:text-white"}`}
      >
        <I name={copied ? "check" : "copy"} size={14} />
        <span>{copied ? "Copied" : "Copy"}</span>
      </button>
    </span>
  );
}
