import Link from "next/link";
import { formatDate, type Article } from "../lib/insights";

const categoryColor: Record<Article["category"], string> = {
  Troubleshooting: "bg-sky-500/10 text-sky-500",
  Security: "bg-red-500/10 text-red-600",
  "Google Workspace": "bg-green-500/10 text-green-700",
  VoIP: "bg-gold-500/20 text-gold-600",
  Cloud: "bg-brand-100 text-brand-700",
};

export default function ArticleCard({ article, featured = false }: { article: Article; featured?: boolean }) {
  return (
    <Link
      href={`/insights/${article.slug}`}
      className={`group flex h-full flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-700/10 ${
        featured ? "lg:flex-row" : ""
      }`}
    >
      {/* Simple branded cover instead of photos: no image downloads */}
      <div
        className={`bg-grid relative flex items-end bg-gradient-to-br from-brand-700 to-sky-500 p-5 ${featured ? "h-44 lg:h-auto lg:w-2/5" : "h-36"}`}
        aria-hidden
      >
        <span className="text-4xl font-extrabold text-white/25">{article.category}</span>
      </div>
      <div className={`flex flex-1 flex-col p-6 ${featured ? "lg:p-8" : ""}`}>
        <div className="flex items-center gap-3 text-xs">
          <span className={`rounded-full px-2.5 py-1 font-bold ${categoryColor[article.category]}`}>{article.category}</span>
          <span className="text-slate-500">{article.readMins} min read</span>
        </div>
        <h3 className={`mt-4 font-bold leading-snug group-hover:text-brand-700 ${featured ? "text-2xl" : "text-lg"}`}>{article.title}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{article.excerpt}</p>
        <p className="mt-5 text-xs text-slate-400">{formatDate(article.date)}</p>
      </div>
    </Link>
  );
}
