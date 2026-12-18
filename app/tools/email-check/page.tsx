import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "../../components/PageHero";
import ServiceDesk from "../../services/[slug]/ServiceDesk";
import { getServices } from "../../lib/services";
import { guideFor } from "../../lib/serviceGuides";

export const metadata: Metadata = {
  title: "Free Email Setup Checker: MX, SPF, DKIM & DMARC",
  description: "Free email setup checker from Accunet Inc. See who hosts your business email and check MX, SPF, DKIM and DMARC records, with plain-English fixes.",
  alternates: { canonical: "/tools/email-check" },
};

export default async function EmailCheckPage() {
  const services = await getServices();
  const match = services.find((s) => guideFor(s.slug, s.title).key === "productivity");
  const slug = match?.slug ?? "google-workspace-microsoft-365";
  const title = match?.title ?? "Google Workspace & Microsoft 365";

  return (
    <main id="main" className="flex-1 bg-slate-50">
      <PageHero
        eyebrow="Free IT tool"
        title="Email Setup Checker"
        text="See who hosts your business email and whether your MX, SPF, DKIM and DMARC records keep your email out of spam and stop others sending as you."
        crumbs={[{ href: "/", label: "Home" }, { href: "/#it-tools", label: "IT Tools" }, { label: "Email Setup Checker" }]}
      />
      <section className="mx-auto w-full max-w-7xl px-5 pt-6 pb-10 sm:px-6 sm:py-14 lg:px-8">
        <ServiceDesk slug={slug} title={title} start="analyze" />
        <p className="mt-6 text-center text-sm text-slate-500">
          Want us to set it up or fix it? <Link href={`/services/${slug}`} className="font-semibold text-brand-700 hover:underline">See our {title} service →</Link>
        </p>
      </section>
    </main>
  );
}
