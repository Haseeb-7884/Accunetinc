import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "../../components/PageHero";
import ServiceDesk from "../../services/[slug]/ServiceDesk";
import { getServices } from "../../lib/services";
import { guideFor } from "../../lib/serviceGuides";

export const metadata: Metadata = {
  title: "Free Website Checker: Security, SEO & Speed",
  description: "Free website checker from Accunet Inc. Find security, SEO, speed and mobile problems on your site, with plain-English fixes and an assistant to help.",
  alternates: { canonical: "/tools/website-check" },
};

export default async function WebsiteCheckPage() {
  const services = await getServices();
  const web = services.find((s) => guideFor(s.slug, s.title).key === "website");
  const slug = web?.slug ?? "website-development";
  const title = web?.title ?? "Website Development";

  return (
    <main id="main" className="flex-1 bg-slate-50">
      <PageHero
        eyebrow="Free IT tool"
        title="Website Checker"
        text="See what's holding your website back: security, Google (SEO), speed and mobile basics. Every problem comes with a plain-English fix, and our assistant can help."
        crumbs={[{ href: "/", label: "Home" }, { href: "/#it-tools", label: "IT Tools" }, { label: "Website Checker" }]}
      />
      <section className="mx-auto w-full max-w-7xl px-5 pt-6 pb-10 sm:px-6 sm:py-14 lg:px-8">
        <ServiceDesk slug={slug} title={title} start="analyze" analyzer />
        <p className="mt-6 text-center text-sm text-slate-500">
          Need a new site or a redesign? <Link href={`/services/${slug}`} className="font-semibold text-brand-700 hover:underline">See our {title} service →</Link>
        </p>
      </section>
    </main>
  );
}
