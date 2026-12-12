import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "../components/PageHero";
import { getDeals } from "../lib/deals";
import DealsGrid from "./DealsGrid";

export const metadata: Metadata = {
  title: "IT Deals & Recommended Products",
  description: "Software, hardware and IT services recommended by the Accunet Inc. team, from trusted vendor partners.",
  alternates: { canonical: "/deals" },
};

export default async function DealsPage() {
  const deals = await getDeals();
  return (
    <main id="main" className="flex-1 bg-brand-50/60">
      <PageHero
        eyebrow="Recommended by our team"
        title="IT deals & products"
        text="Tools and services we trust, from vetted vendor partners. Click through to buy directly from the vendor."
        crumbs={[{ href: "/", label: "Home" }, { label: "Deals" }]}
      />
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-6 sm:py-16 lg:px-8">
        <DealsGrid deals={deals} />
        <p className="mt-10 text-center text-xs text-slate-500">
          Disclosure: Accunet may earn a commission when you buy through these links, at no extra cost to you.{" "}
          <Link href="/partners" className="font-semibold text-brand-700 hover:underline">Become a vendor partner</Link>
        </p>
      </div>
    </main>
  );
}
