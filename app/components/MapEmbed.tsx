"use client";

import { useState } from "react";

/**
 * Click-to-load map. Google Maps pulls in roughly 1 MB of scripts, so we show a
 * lightweight placeholder and only load the real map when the visitor asks for it.
 */
export default function MapEmbed({ address }: { address: string }) {
  const [show, setShow] = useState(false);
  const q = encodeURIComponent(address);

  if (show) {
    return (
      <iframe
        title="Map of the Accunet Inc. office"
        src={`https://www.google.com/maps?q=${q}&output=embed`}
        className="h-56 w-full sm:h-64"
        referrerPolicy="no-referrer-when-downgrade"
      />
    );
  }

  return (
    <div className="bg-grid relative flex h-56 w-full flex-col items-center justify-center gap-3 bg-brand-800/40 text-white sm:h-64">
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#ffc91f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12z" />
        <circle cx="12" cy="9" r="2.5" />
      </svg>
      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => setShow(true)}
          className="rounded-md bg-gold-500 px-4 py-2 text-xs font-bold uppercase tracking-wider text-brand-900 transition hover:bg-gold-400"
        >
          Show map
        </button>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${q}`}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md border border-white/40 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/10"
        >
          Open in Google Maps
        </a>
      </div>
    </div>
  );
}
