import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "../components/PageHero";
import HelpDeskForm from "./HelpDeskForm";
import { EMAIL } from "../lib/site";

export const metadata: Metadata = {
  title: "Help Desk – Open a Support Ticket",
  description: "Open an IT support ticket with Accunet Inc. Report computer, email, network, website, cloud or Microsoft 365 problems and get a reference number.",
  alternates: { canonical: "/help-desk" },
};

const steps = [
  { title: "Submit your ticket", text: "Fill in the form. You get a reference number straight away." },
  { title: "We review it", text: "A technician reads your ticket and replies within one business day, faster for urgent issues." },
  { title: "We fix it", text: "Often remotely, with your permission. We keep you updated until it's solved." },
];

export default function HelpDeskPage() {
  return (
    <main id="main" className="flex-1 bg-brand-50/60">
      <PageHero
        eyebrow="Help desk"
        title="How can we help today?"
        text="Tell us what's going wrong and we'll track it until it's fixed. For the quickest help, add your system details."
        crumbs={[{ href: "/", label: "Home" }, { label: "Help desk" }]}
      />

      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1fr_340px] lg:px-8">
        <div>
          <HelpDeskForm />
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
            <h2 className="font-bold">What happens next</h2>
            <ol className="mt-5 space-y-5">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold-500 text-sm font-extrabold text-brand-900">{i + 1}</span>
                  <span>
                    <span className="block text-sm font-bold">{s.title}</span>
                    <span className="block text-sm text-slate-600">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl bg-brand-700 p-6 text-white">
            <h2 className="font-bold">Need hands-on help now?</h2>
            <p className="mt-2 text-sm text-white/75">Book a remote session and a technician will connect to your computer securely.</p>
            <Link href="/#support-plans" className="mt-5 block rounded-md bg-gold-500 py-3 text-center text-sm font-bold uppercase tracking-wider text-brand-900 hover:bg-gold-400">
              Book remote support
            </Link>
          </div>

          <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
            <h2 className="font-bold">Helpful tools</h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li><Link href="/tools/system-check" className="font-semibold text-brand-700 hover:underline">Run a system check →</Link></li>
              <li><Link href="/insights/speed-up-a-slow-computer" className="font-semibold text-brand-700 hover:underline">Fix a slow computer →</Link></li>
              <li><Link href="/insights/spot-a-phishing-email" className="font-semibold text-brand-700 hover:underline">Spot a phishing email →</Link></li>
              <li className="pt-2 text-slate-500">Or email us at <a href={`mailto:${EMAIL}`} className="font-semibold text-brand-700">{EMAIL}</a></li>
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}
