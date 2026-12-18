import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "../../components/PageHero";
import ServiceDesk from "../../services/[slug]/ServiceDesk";
import { getServices } from "../../lib/services";
import { guideFor } from "../../lib/serviceGuides";

export const metadata: Metadata = {
  title: "Free Cloud Hosting Checker: Host, SSL, CDN & DNS",
  description: "Free cloud hosting checker from Accunet Inc. Find where a site is hosted (AWS, Google Cloud, Azure) and check its SSL certificate, HTTPS, HTTP/2, CDN and DNS.",
  alternates: { canonical: "/tools/cloud-check" },
};

export default async function CloudCheckPage() {
  const services = await getServices();
  const match = services.find((s) => guideFor(s.slug, s.title).key === "cloud");
  const slug = match?.slug ?? "cloud-computing";
  const title = match?.title ?? "Cloud Computing";

  return (
    <main id="main" className="flex-1 bg-slate-50">
      <PageHero
        eyebrow="Free IT tool"
        title="Cloud Hosting Checker"
        text="Find out where your website or app is hosted, and check its SSL certificate, HTTPS setup, HTTP/2, CDN, response time and DNS in about 10 seconds."
        crumbs={[{ href: "/", label: "Home" }, { href: "/#it-tools", label: "IT Tools" }, { label: "Cloud Hosting Checker" }]}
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
