import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHero from "../../components/PageHero";
import ArticleArt from "../../components/ArticleArt";
import ArticleCard from "../../components/ArticleCard";
import { ARTICLES, formatDate, getArticle, type Block } from "../../lib/insights";
import { SITE } from "../../lib/site";

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/insights/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return {};
  return {
    title: article.title,
    description: article.excerpt,
    alternates: { canonical: `/insights/${article.slug}` },
    openGraph: { type: "article", url: `/insights/${article.slug}`, title: article.title, description: article.excerpt, publishedTime: article.date, images: ["/opengraph-image"] },
  };
}

function Render({ block }: { block: Block }) {
  switch (block.type) {
    case "h2":
      return <h2 className="mt-10 text-xl font-bold sm:text-2xl">{block.text}</h2>;
    case "p":
      return <p className="mt-4 leading-relaxed text-slate-700">{block.text}</p>;
    case "list":
      return (
        <ul className="mt-4 space-y-2.5">
          {block.items.map((item) => (
            <li key={item} className="flex gap-3 leading-relaxed text-slate-700">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" aria-hidden />
              {item}
            </li>
          ))}
        </ul>
      );
    case "tip":
      return (
        <div className="mt-10 rounded-2xl border-l-4 border-gold-500 bg-brand-50 p-6">
          <p className="font-semibold text-brand-800">{block.text}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/help-desk" className="rounded-md bg-brand-700 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-brand-800">
              Open a ticket
            </Link>
            <Link href="/#support-plans" className="rounded-md bg-gold-500 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-brand-900 hover:bg-gold-400">
              Book remote support
            </Link>
          </div>
        </div>
      );
  }
}

export default async function ArticlePage({ params }: PageProps<"/insights/[slug]">) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  const related = ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 3);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.date,
    author: { "@type": "Organization", name: SITE.name },
    publisher: { "@type": "Organization", name: SITE.name },
    mainEntityOfPage: `${SITE.url}/insights/${article.slug}`,
  };

  return (
    <main id="main" className="flex-1 bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageHero
        eyebrow={article.category}
        title={article.title}
        crumbs={[{ href: "/", label: "Home" }, { href: "/insights", label: "Insights" }, { label: article.category }]}
      >
        <p className="animate-fade-up mt-5 text-sm text-white/70">
          {formatDate(article.date)} · {article.readMins} min read · By the Accunet team
        </p>
      </PageHero>

      <article className="mx-auto max-w-3xl px-5 py-12 text-[17px] sm:px-6 sm:py-16">
        <div className="mb-10 overflow-hidden rounded-2xl shadow-lg ring-1 ring-black/5">
          <ArticleArt article={article} className="block aspect-[16/9] h-auto w-full" />
        </div>
        <p className="text-lg font-medium leading-relaxed text-ink sm:text-xl">{article.excerpt}</p>
        {article.body.map((block, i) => (
          <Render key={i} block={block} />
        ))}
      </article>

      <section className="border-t border-slate-200 bg-brand-50/60 py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-extrabold tracking-tight">More from IT Insights</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {related.map((a) => (
              <ArticleCard key={a.slug} article={a} />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
