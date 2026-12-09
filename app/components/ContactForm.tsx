"use client";

import { useState, type FormEvent } from "react";

type Errors = Partial<Record<"name" | "email" | "message", string>>;

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-base sm:text-sm text-ink placeholder:text-slate-400 outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-100";

export default function ContactForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const service = String(data.get("service") ?? "");
    const message = String(data.get("message") ?? "").trim();

    const next: Errors = {};
    if (!name) next.name = "Please enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "Please enter a valid email address.";
    if (!message) next.message = "Please tell us a little about your project.";
    setErrors(next);
    if (Object.keys(next).length) return;

    // No backend yet: hand the message to the visitor's email app.
    const subject = encodeURIComponent(`Website enquiry${service ? `: ${service}` : ""}`);
    const body = encodeURIComponent(`${message}\n\n${name}\n${email}`);
    window.location.href = `mailto:info@accunetinc.net?subject=${subject}&body=${body}`;
    setSent(true);
  }

  if (sent) {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-3xl bg-white p-10 text-center shadow-2xl shadow-brand-950/20">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-green-100 text-2xl text-green-600">✓</div>
        <h3 className="mt-5 text-xl font-bold">Thanks, your email is ready</h3>
        <p className="mt-2 text-sm text-slate-600">
          Your email app should have opened with your message. Press send there and we&apos;ll reply within one business day.
        </p>
        <button onClick={() => setSent(false)} className="mt-6 text-sm font-semibold text-brand-700 hover:underline">
          Write another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-2xl bg-white p-6 shadow-2xl shadow-brand-950/20 sm:p-10">
      <h3 className="text-2xl font-bold">Say hello</h3>
      <p className="mt-1 text-sm text-slate-500">Tell us about your project and we&apos;ll get back to you.</p>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-medium">Name</label>
          <input id="name" name="name" autoComplete="name" placeholder="Jane Smith" className={inputClass} />
          {errors.name && <p className="mt-1.5 text-xs text-red-600">{errors.name}</p>}
        </div>
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" placeholder="jane@company.com" className={inputClass} />
          {errors.email && <p className="mt-1.5 text-xs text-red-600">{errors.email}</p>}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="service" className="mb-1.5 block text-sm font-medium">I&apos;m interested in</label>
          <select id="service" name="service" className={inputClass} defaultValue="">
            <option value="">Choose a service (optional)</option>
            <option>Website development</option>
            <option>Google Workspace</option>
            <option>Cloud computing</option>
            <option>VoIP telephony</option>
            <option>Remote IT support</option>
            <option>Careers</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="message" className="mb-1.5 block text-sm font-medium">Message</label>
          <textarea id="message" name="message" rows={5} placeholder="What are you looking to build?" className={inputClass} />
          {errors.message && <p className="mt-1.5 text-xs text-red-600">{errors.message}</p>}
        </div>
      </div>

      <button
        type="submit"
        className="mt-8 w-full rounded-md bg-brand-700 px-6 py-4 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-brand-800 focus:outline-none focus:ring-4 focus:ring-brand-100"
      >
        Send message
      </button>
    </form>
  );
}
