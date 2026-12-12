import Link from "next/link";
import type { CSSProperties } from "react";
import ArticleCard from "./ArticleCard";
import { ARTICLES } from "../lib/insights";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export default function LatestInsights() {
  const latest = [...ARTICLES].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  return (
    <section id="insights" className="bg-white pb-20 sm:pb-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div data-reveal className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">IT insights</p>
            <h2 className="mt-3 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">Latest tips from our team</h2>
            <span className="mt-5 block h-1 w-14 rounded-full bg-gold-500" aria-hidden />
          </div>
          <Link href="/insights" className="text-sm font-bold uppercase tracking-wider text-brand-700 hover:text-brand-600">
            See all articles →
          </Link>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {latest.map((a, i) => (
            <div key={a.slug} data-reveal style={delay(i * 100)}>
              <ArticleCard article={a} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
