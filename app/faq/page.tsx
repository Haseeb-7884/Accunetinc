import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "../components/PageHero";
import FaqList from "../components/FaqList";
import { FAQ_GROUPS, ALL_FAQS, faqJsonLd } from "../lib/faqs";
import { EMAIL } from "../lib/site";

export const metadata: Metadata = {
  title: "FAQs – Services, Remote Support, Deals & Vendors",
  description:
    "Answers to common questions about Accunet Inc.: our services, remote IT support prices and safety, how our IT deals work, and how vendors join as partners.",
  alternates: { canonical: "/faq" },
};

// One small icon per topic.
const ICONS: Record<string, React.ReactNode> = {
  general: <><circle cx="12" cy="12" r="9" /><path d="M12 16v-4M12 8h.01" /></>,
  services: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></>,
  "remote-support": <><path d="M14.7 6.3a4 4 0 0 0 5 5L22 14l-8 8-3-3 8-8" /><path d="M9.3 17.7a4 4 0 0 1-5-5L2 10l8-8 3 3-8 8" /></>,
  deals: <><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.8h7.7a2 2 0 0 0 2-1.6L21 8H6" /><circle cx="10" cy="20.5" r="1" /><circle cx="17" cy="20.5" r="1" /></>,
  vendors: <><path d="M3 21h18M5 21V8l7-5 7 5v13" /><path d="M9 21v-6h6v6" /></>,
};

function TopicIcon({ id, className = "" }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {ICONS[id]}
    </svg>
  );
}

// Running question numbers across topics (01, 02 ... 22).
const STARTS = FAQ_GROUPS.map((_, i) => 1 + FAQ_GROUPS.slice(0, i).reduce((sum, g) => sum + g.items.length, 0));

export default function FaqPage() {
  return (
    <main id="main" className="flex-1 bg-slate-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(ALL_FAQS)) }} />
      <PageHero
        eyebrow="FAQs"
        title="Frequently asked questions"
        text={`${ALL_FAQS.length} quick answers about our services, remote support, IT deals and the vendor program.`}
        crumbs={[{ href: "/", label: "Home" }, { label: "FAQs" }]}
      />

      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-6 sm:py-16 lg:px-8">
        {/* Topic cards */}
        <nav aria-label="FAQ topics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {FAQ_GROUPS.map((g) => (
            <a
              key={g.id}
              href={`#${g.id}`}
              className="group flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-brand-600/40 sm:p-5"
            >
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-700 group-hover:text-white">
                <TopicIcon id={g.id} className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-bold text-slate-900">{g.title}</span>
                <span className="text-xs text-slate-500">{g.items.length} questions</span>
              </span>
            </a>
          ))}
        </nav>

        <div className="mt-14 space-y-14">
          {FAQ_GROUPS.map((g, gi) => {
            const start = STARTS[gi];
            return (
              <section key={g.id} id={g.id} className="scroll-mt-28 lg:grid lg:grid-cols-[280px_1fr] lg:gap-12">
                <header className="mb-5 flex items-start gap-4 lg:sticky lg:top-28 lg:mb-0 lg:self-start">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-700 text-white shadow-lg shadow-brand-700/20">
                    <TopicIcon id={g.id} className="h-6 w-6" />
                  </span>
                  <div>
                    <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">{g.title}</h2>
                    <p className="mt-1 text-sm text-slate-500">{g.text}</p>
                    <span className="mt-3 block h-1 w-10 rounded-full bg-gold-500" aria-hidden />
                  </div>
                </header>
                <FaqList items={g.items} group="faq" startAt={start} />
              </section>
            );
          })}
        </div>

        <div className="relative mt-16 overflow-hidden rounded-2xl bg-brand-700 p-6 text-white sm:p-10">
          <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight">Still have a question?</h2>
              <p className="mt-2 max-w-md text-sm text-white/80">Ask us directly. Our team replies within one business day.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/#contact" className="inline-flex h-11 items-center rounded-lg bg-gold-500 px-5 text-sm font-bold text-brand-900 hover:bg-gold-400">Ask us</Link>
              <Link href="/help-desk" className="inline-flex h-11 items-center rounded-lg bg-white/10 px-5 text-sm font-semibold ring-1 ring-white/25 hover:bg-white/20">Open a ticket</Link>
              <a href={`mailto:${EMAIL}`} className="inline-flex h-11 items-center rounded-lg bg-white/10 px-5 text-sm font-semibold ring-1 ring-white/25 hover:bg-white/20">Email us</a>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
