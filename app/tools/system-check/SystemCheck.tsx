"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { SYSTEM_LABELS, formatSystemInfo, getSystemInfo, type SystemInfo } from "../../lib/systemInfo";

type Latency = { ms: number; label: string; tone: "good" | "ok" | "slow" };

/** Times a few tiny requests to our own server: a rough "how responsive is your connection" check. */
async function measureLatency(): Promise<Latency> {
  const times: number[] = [];
  for (let i = 0; i < 5; i++) {
    const t0 = performance.now();
    await fetch(`/robots.txt?ping=${Date.now()}-${i}`, { cache: "no-store" });
    times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  const ms = Math.round(times[Math.floor(times.length / 2)]); // median
  if (ms < 100) return { ms, label: "Excellent", tone: "good" };
  if (ms < 250) return { ms, label: "Good", tone: "ok" };
  return { ms, label: "Slow", tone: "slow" };
}

const toneClass = { good: "bg-green-100 text-green-700", ok: "bg-gold-500/20 text-gold-600", slow: "bg-red-100 text-red-600" };

export default function SystemCheck() {
  const [info, setInfo] = useState<SystemInfo | null>(null);
  const [latency, setLatency] = useState<Latency | null>(null);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);

  const run = useCallback(async () => {
    setRunning(true);
    setInfo(getSystemInfo());
    setLatency(null);
    try {
      setLatency(await measureLatency());
    } catch {
      setLatency(null);
    }
    setRunning(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- runs the browser-only check once on load
    run();
  }, [run]);

  async function copy() {
    if (!info) return;
    await navigator.clipboard.writeText(formatSystemInfo(info, latency ? `${latency.ms} ms (${latency.label})` : undefined));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-brand-700 p-6 text-white sm:col-span-2">
          <p className="text-xs font-bold uppercase tracking-wider text-gold-400">Response time to our server</p>
          <div className="mt-3 flex items-end gap-3">
            <span className="text-5xl font-extrabold" aria-live="polite">{latency ? latency.ms : running ? "…" : "–"}</span>
            <span className="pb-1.5 text-white/70">ms</span>
            {latency && <span className={`mb-2 rounded-full px-2.5 py-1 text-xs font-bold ${toneClass[latency.tone]}`}>{latency.label}</span>}
          </div>
          <p className="mt-3 text-sm text-white/70">
            Lower is better. Under 100 ms feels instant; above 250 ms you may notice lag in video calls and online meetings.
          </p>
        </div>
        <div className="flex flex-col gap-3 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
          <button
            type="button"
            onClick={run}
            disabled={running}
            className="rounded-md bg-brand-700 py-3 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-brand-800 disabled:opacity-50"
          >
            {running ? "Checking…" : "Run again"}
          </button>
          <button
            type="button"
            onClick={copy}
            disabled={!info}
            className="rounded-md border border-brand-700/30 py-3 text-sm font-bold uppercase tracking-wider text-brand-700 transition hover:border-brand-700"
          >
            {copied ? "Copied ✓" : "Copy report"}
          </button>
          <Link href="/help-desk?system=1" className="rounded-md bg-gold-500 py-3 text-center text-sm font-bold uppercase tracking-wider text-brand-900 transition hover:bg-gold-400">
            Open a ticket with this
          </Link>
        </div>
      </div>

      {/* Details */}
      <div className="mt-6 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
        <dl className="grid sm:grid-cols-2">
          {(Object.keys(SYSTEM_LABELS) as (keyof SystemInfo)[]).map((k) => (
            <div key={k} className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4 sm:odd:border-r">
              <dt className="text-sm text-slate-500">{SYSTEM_LABELS[k]}</dt>
              <dd className="text-right text-sm font-semibold">{info ? info[k] : "…"}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="mt-4 text-xs text-slate-500">
        Everything is read inside your browser. Nothing is sent to us unless you copy the report or attach it to a ticket.
      </p>
    </div>
  );
}
