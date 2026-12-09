"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { answer, WELCOME, type Reply } from "./knowledge";

type Message = { id: number; from: "bot" | "user"; reply: Reply };

let nextId = 1;

export default function ChatPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>([{ id: nextId++, from: "bot", reply: WELCOME }]);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing]);

  useEffect(() => {
    if (!open) return;
    // Focus the input on larger screens; on phones this would pop the keyboard up immediately.
    if (window.matchMedia("(min-width: 640px)").matches) inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function ask(question: string) {
    const q = question.trim();
    if (!q || typing) return;
    setMessages((m) => [...m, { id: nextId++, from: "user", reply: { text: q } }]);
    setInput("");
    setTyping(true);
    // A short pause so the reply feels conversational.
    setTimeout(() => {
      setMessages((m) => [...m, { id: nextId++, from: "bot", reply: answer(q) }]);
      setTyping(false);
    }, 450 + Math.min(q.length * 8, 400));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    ask(input);
  }

  function reset() {
    setMessages([{ id: nextId++, from: "bot", reply: WELCOME }]);
  }

  const last = messages[messages.length - 1];

  return (
    <section
      role="dialog"
      aria-label="Accunet assistant"
      aria-hidden={!open}
      className={`fixed z-[56] flex flex-col overflow-hidden bg-white shadow-2xl shadow-brand-950/30 max-sm:inset-0 sm:right-6 sm:bottom-24 sm:h-[min(600px,calc(100dvh-8rem))] sm:w-[380px] sm:rounded-2xl sm:border sm:border-slate-200 ${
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
          <p className="text-xs text-white/70">Instant answers about our services</p>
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
            <div className="max-w-[85%]">
              <div
                className={`whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.from === "user" ? "rounded-br-sm bg-brand-700 text-white" : "rounded-bl-sm border border-slate-200 bg-white text-ink"
                }`}
              >
                {m.reply.text}
              </div>
              {m.reply.actions && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {m.reply.actions.map((a) => {
                    const external = a.href.startsWith("http");
                    return (
                      <a
                        key={a.label}
                        href={a.href}
                        onClick={() => a.href.startsWith("#") && window.innerWidth < 640 && onClose()}
                        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-bold text-brand-900 transition hover:bg-gold-400"
                      >
                        {a.label}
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

      {/* Quick replies for the latest bot message */}
      {!typing && last.from === "bot" && last.reply.suggestions && (
        <div className="flex gap-2 overflow-x-auto border-t border-slate-100 bg-white px-4 py-3 [scrollbar-width:none]">
          {last.reply.suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => ask(s)}
              className="shrink-0 rounded-full border border-brand-600/30 px-3.5 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <label htmlFor="chat-input" className="sr-only">Type your question</label>
        <input
          ref={inputRef}
          id="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your question…"
          autoComplete="off"
          maxLength={300}
          className="min-w-0 flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-base outline-none transition focus:border-brand-600 focus:bg-white sm:text-sm"
        />
        <button
          type="submit"
          disabled={!input.trim() || typing}
          aria-label="Send"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-700 text-white transition hover:bg-brand-800 disabled:opacity-40"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </form>
    </section>
  );
}
