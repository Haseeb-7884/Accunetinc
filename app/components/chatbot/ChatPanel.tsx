"use client";

import { useEffect, useRef, useState } from "react";
import { NODES, type Node } from "./flow";
import type { Action } from "./knowledge";

type Message = { id: number; from: "bot" | "user"; text: string; actions?: Action[] };

let nextId = 1;
const botMessage = (node: Node): Message => ({ id: nextId++, from: "bot", text: node.text, actions: node.actions });

export default function ChatPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>(() => [botMessage(NODES.root)]);
  const [path, setPath] = useState<string[]>(["root"]); // visited nodes, for Back
  const [typing, setTyping] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const firstOption = useRef<HTMLButtonElement>(null);
  const current = NODES[path[path.length - 1]] ?? NODES.root;

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing]);

  useEffect(() => {
    if (!open) return;
    if (window.matchMedia("(min-width: 640px)").matches) firstOption.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function choose(label: string, to: string, nextPath: string[]) {
    if (typing || !NODES[to]) return;
    setMessages((m) => [...m, { id: nextId++, from: "user", text: label.replace(/^[^\p{L}\p{N}]+/u, "") }]);
    setTyping(true);
    // A short pause so the reply feels conversational.
    setTimeout(() => {
      setMessages((m) => [...m, botMessage(NODES[to])]);
      setPath(nextPath);
      setTyping(false);
    }, 420);
  }

  function reset() {
    setMessages([botMessage(NODES.root)]);
    setPath(["root"]);
  }

  return (
    <section
      role="dialog"
      aria-label="Accunet assistant"
      aria-hidden={!open}
      className={`fixed z-[56] flex flex-col overflow-hidden bg-white shadow-2xl shadow-brand-950/30 max-sm:inset-0 sm:right-6 sm:bottom-24 sm:h-[min(620px,calc(100dvh-8rem))] sm:w-[380px] sm:rounded-2xl sm:border sm:border-slate-200 ${
        open ? "animate-fade-up" : "hidden"
      }`}
    >
      {/* Header */}
      <header className="flex items-center gap-3 bg-brand-700 px-4 py-3.5 text-white">
        <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold-500 text-brand-900">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z" />
          </svg>
          <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-brand-700 bg-green-400" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-tight">Accunet Assistant</p>
          <p className="text-xs text-white/70">Tap an option to get answers</p>
        </div>
        <button type="button" onClick={reset} className="rounded-md p-2 text-white/80 hover:bg-white/10 hover:text-white" aria-label="Restart chat" title="Restart chat">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>
        <button type="button" onClick={onClose} className="rounded-md p-2 text-white/80 hover:bg-white/10 hover:text-white" aria-label="Close chat">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      {/* Messages */}
      <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto overscroll-contain bg-brand-50/60 px-4 py-5" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
            <div className="max-w-[88%]">
              <div
                className={`whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.from === "user" ? "rounded-br-sm bg-brand-700 text-white" : "rounded-bl-sm border border-slate-200 bg-white text-ink"
                }`}
              >
                {m.text}
              </div>
              {m.actions && m.actions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {m.actions.map((a) => {
                    const external = a.href.startsWith("http");
                    return (
                      <a
                        key={a.href}
                        href={a.href}
                        onClick={() => a.href.startsWith("/") && window.innerWidth < 640 && onClose()}
                        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-bold text-brand-900 transition hover:bg-gold-400"
                      >
                        {a.label} →
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}

        {typing && (
          <div className="flex" aria-label="Assistant is typing">
            <div className="flex gap-1 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3.5">
              {[0, 150, 300].map((d) => (
                <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-brand-600/60" style={{ animationDelay: `${d}ms` }} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Choices for the current step */}
      <div className="border-t border-slate-200 bg-white px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <p className="px-1 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Choose an option</p>
        <div className="grid max-h-[40vh] grid-cols-2 gap-2 overflow-y-auto sm:max-h-56">
          {current.options.map((o, i) => (
            <button
              key={o.to + o.label}
              ref={i === 0 ? firstOption : undefined}
              type="button"
              disabled={typing}
              onClick={() => choose(o.label, o.to, [...path, o.to])}
              className={`rounded-xl border border-brand-600/25 bg-brand-50/50 px-3 py-2.5 text-left text-[13px] font-semibold leading-snug text-brand-800 transition hover:border-brand-600 hover:bg-brand-50 disabled:opacity-50 ${
                current.options.length % 2 === 1 && i === current.options.length - 1 ? "col-span-2" : ""
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
        {path.length > 1 && (
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              disabled={typing}
              onClick={() => {
                const back = path.slice(0, -1);
                choose("Back", back[back.length - 1], back);
              }}
              className="flex-1 rounded-lg px-3 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100"
            >
              ← Back
            </button>
            <button type="button" disabled={typing} onClick={() => choose("Main menu", "root", ["root"])} className="flex-1 rounded-lg px-3 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100">
              ⌂ Main menu
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
