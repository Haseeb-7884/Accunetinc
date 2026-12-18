import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHero from "../../components/PageHero";
import ServiceIcon from "../../components/ServiceIcon";
import ServiceDesk from "./ServiceDesk";
import { getServices } from "../../lib/services";
import { guideFor } from "../../lib/serviceGuides";
import { TOOL_FOR_GUIDE, TOOL_INFO } from "../../lib/domainTools";
import { SITE } from "../../lib/site";

export async function generateStaticParams() {
  return (await getServices()).map((s) => ({ slug: s.slug }));
}

async function find(slug: string) {
  return (await getServices()).find((s) => s.slug === slug);
}

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const service = await find((await params).slug);
  if (!service) return {};
  return {
    title: `${service.title} – Get started`,
    description: `${service.summary} Get started online, ask our ${service.title} assistant, or check an issue in a few taps.`,
    alternates: { canonical: `/services/${service.slug}` },
    openGraph: { url: `/services/${service.slug}`, title: `${service.title} | ${SITE.name}`, description: service.summary, images: ["/opengraph-image"] },
  };
}

export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const service = await find(slug);
  if (!service) notFound();
  const guide = guideFor(service.slug, service.title);
  const analyzer = guide.key === "website";
  const tool = TOOL_FOR_GUIDE[guide.key];
  const others = (await getServices()).filter((s) => s.slug !== service.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.title,
    description: service.summary,
    url: `${SITE.url}/services/${service.slug}`,
    provider: { "@type": "Organization", name: SITE.name, url: SITE.url },
    areaServed: "US",
  };

  return (
    <main id="main" className="flex-1 bg-slate-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageHero
        aside={<HowItWorks title={service.title} />}
        eyebrow="Our services"
        title={service.title}
        text={service.summary}
        crumbs={[{ href: "/", label: "Home" }, { href: "/#services", label: "Services" }, { label: service.title }]}
      >
        <ul className="animate-fade-up mt-5 flex flex-wrap gap-1.5 sm:mt-6 sm:gap-2">
          {service.points.map((p) => (
            <li key={p} className="flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-white/90 ring-1 ring-white/15 sm:text-sm">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-gold-400" aria-hidden><path d="M5 12l5 5L20 7" /></svg>
              {p}
            </li>
          ))}
        </ul>
        <div className="animate-fade-up mt-7 grid grid-cols-2 gap-3 sm:flex">
          <a href="#start" className="inline-flex min-h-12 items-center justify-center rounded-md bg-gold-500 px-3 py-3 text-center text-[13px] font-bold uppercase tracking-wide text-brand-900 shadow-lg shadow-gold-500/25 transition hover:bg-gold-400 sm:px-7 sm:text-sm">
            Get started
          </a>
          <a href={analyzer || tool ? "#analyze" : "#ask"} className="inline-flex min-h-12 items-center justify-center rounded-md border border-white/35 px-3 py-3 text-center text-[13px] font-bold uppercase tracking-wide text-white transition hover:bg-white/10 sm:px-7 sm:text-sm">
            {analyzer ? <><span className="sm:hidden">Check my site</span><span className="hidden sm:inline">Analyze my website</span></>
              : tool ? <><span className="sm:hidden">{TOOL_INFO[tool].button}</span><span className="hidden sm:inline">{TOOL_INFO[tool].tab}</span></>
              : "Ask a question"}
          </a>
        </div>
        {service.price_label && <p className="animate-fade-up mt-4 text-sm font-semibold text-gold-400">{service.price_label}</p>}
      </PageHero>

      <section className="mx-auto w-full max-w-7xl px-5 pt-6 pb-10 sm:px-6 sm:py-14 lg:px-8">
        <MobileSteps />
        <ServiceDesk slug={service.slug} title={service.title} analyzer={analyzer} />
      </section>

      {others.length > 0 && (
        <section className="border-t border-slate-200 bg-white py-12 sm:py-16">
          <div className="mx-auto w-full max-w-7xl px-5 sm:px-6 lg:px-8">
            <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">Other services</h2>
            <div className={`mt-6 grid gap-4 ${otherCols(others.length + 1)}`}>
              {others.map((s) => (
                <Link key={s.slug} href={`/services/${s.slug}`} className="group flex min-w-0 items-center gap-4 rounded-xl p-4 ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-brand-600/40">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 group-hover:bg-brand-700 group-hover:text-gold-500">
                    <ServiceIcon name={s.icon} size={22} />
                  </span>
                  <span className="min-w-0 font-semibold leading-snug text-slate-900">{s.title}</span>
                  <span className="ml-auto text-brand-600" aria-hidden>→</span>
                </Link>
              ))}
              <Link href="/#remote-support" className="group flex min-w-0 items-center gap-4 rounded-xl p-4 ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-brand-600/40">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 group-hover:bg-brand-700 group-hover:text-gold-500">
                  <ServiceIcon name="support" size={22} />
                </span>
                <span className="min-w-0 font-semibold leading-snug text-slate-900">Remote IT Support</span>
                <span className="ml-auto text-brand-600" aria-hidden>→</span>
              </Link>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

/** Grid columns for the "Other services" cards, so no row is left with a lone card. */
function otherCols(n: number) {
  if (n === 1) return "";
  if (n === 2) return "sm:grid-cols-2";
  if (n === 3) return "md:grid-cols-3";
  if (n === 4) return "sm:grid-cols-2 lg:grid-cols-4";
  return "sm:grid-cols-2 lg:grid-cols-3";
}

const STEPS = [
  { t: "Tell us what you need", short: "Tell us", d: "Fill in the short form below. It takes about 2 minutes." },
  { t: "We reply in 1 business day", short: "Reply in 1 day", d: "A specialist reviews your request and follows up by email." },
  { t: "Plan the work together", short: "Plan together", d: "A short call to agree scope, timeline and price. No obligation." },
];

/** Phones only: the three steps as a compact strip above the form. */
function MobileSteps() {
  return (
    <ol className="mb-6 grid grid-cols-3 gap-2 sm:hidden" aria-label="How it works">
      {STEPS.map((s, i) => (
        <li key={s.t} className="flex flex-col items-center gap-1.5 rounded-xl bg-white px-2 py-3 text-center ring-1 ring-slate-200">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-gold-500 text-xs font-extrabold text-brand-900">{i + 1}</span>
          <span className="text-[12px] font-semibold leading-tight text-slate-800">{s.short}</span>
        </li>
      ))}
    </ol>
  );
}

/** Balances the hero on wide screens: what happens after someone gets started. */
function HowItWorks({ title }: { title: string }) {
  return (
    <div className="rounded-2xl bg-white/10 p-6 ring-1 ring-white/15 backdrop-blur-sm">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">How it works</p>
      <p className="mt-2 text-lg font-bold leading-snug">Getting started with {title}</p>
      <ol className="mt-5 space-y-4">
        {STEPS.map((s, i) => (
          <li key={s.t} className="flex gap-3.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold-500 text-sm font-extrabold text-brand-900">{i + 1}</span>
            <span>
              <span className="block text-sm font-semibold">{s.t}</span>
              <span className="mt-0.5 block text-[13px] leading-relaxed text-white/70">{s.d}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
