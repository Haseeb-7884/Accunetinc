import type { Metadata } from "next";
import PageHero from "../components/PageHero";
import ArticleCard from "../components/ArticleCard";
import { ARTICLES } from "../lib/insights";

export const metadata: Metadata = {
  title: "IT Insights – Tips & Guides",
  description: "Practical IT tips and guides from Accunet Inc.: troubleshooting, cyber security, Google Workspace migration and choosing between Google Workspace and Microsoft 365.",
  alternates: { canonical: "/insights" },
};

export default function InsightsPage() {
  const [featured, ...rest] = [...ARTICLES].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <main id="main" className="flex-1 bg-brand-50/60">
      <PageHero
        eyebrow="IT insights"
        title="Tips and guides from our team"
        text="Practical advice to keep your computers, email and phones running smoothly, written by the people who fix them every day."
        crumbs={[{ href: "/", label: "Home" }, { label: "Insights" }]}
      />
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 sm:py-20 lg:px-8">
        <ArticleCard article={featured} featured />
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {rest.map((a) => (
            <ArticleCard key={a.slug} article={a} />
          ))}
        </div>
      </div>
    </main>
  );
}
