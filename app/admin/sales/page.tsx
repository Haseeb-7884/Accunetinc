import type { Metadata } from "next";
import { PageTitle, Panel, StatCard, Empty } from "../../components/dashboard/ui";
import { requireAdmin } from "../../lib/auth";
import { createClient } from "../../lib/supabase/server";
import { daysAgo, money } from "../../lib/format";
import SalesTable, { type Sale } from "./SalesTable";

export const metadata: Metadata = { title: "Clicks & sales" };

export default async function SalesPage() {
  await requireAdmin();
  const db = await createClient();
  const [{ data: sales }, { data: clicks }] = await Promise.all([
    db.from("conversions").select("*, vendors(company), products(title)").order("created_at", { ascending: false }).limit(200),
    db.from("clicks").select("vendor_id, vendors(company)").gte("created_at", daysAgo(30)).limit(5000),
  ]);
  const rows = (sales ?? []) as Sale[];
  const sum = (status: string[]) => rows.filter((r) => status.includes(r.status)).reduce((a, r) => a + Number(r.commission), 0);

  const byVendor = new Map<string, { name: string; clicks: number; sales: number }>();
  for (const c of (clicks ?? []) as unknown as { vendor_id: string; vendors: { company: string } | null }[]) {
    const v = byVendor.get(c.vendor_id) ?? { name: c.vendors?.company ?? "Accunet (own)", clicks: 0, sales: 0 };
    v.clicks++;
    byVendor.set(c.vendor_id, v);
  }
  for (const r of rows) {
    const v = byVendor.get(r.vendor_id) ?? { name: r.vendors?.company ?? "Vendor", clicks: 0, sales: 0 };
    v.sales++;
    byVendor.set(r.vendor_id, v);
  }
  const leaderboard = [...byVendor.values()].sort((a, b) => b.clicks - a.clicks).slice(0, 8);
  const maxClicks = Math.max(1, ...leaderboard.map((v) => v.clicks));

  return (
    <div className="space-y-8">
      <PageTitle title="Clicks & sales" text="Affiliate traffic sent to vendors and the commission it earned." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Clicks (30 days)" value={clicks?.length ?? 0} />
        <StatCard label="Pending commission" value={money(sum(["pending"]))} hint="Waiting for your review" />
        <StatCard tone="gold" label="Approved, unpaid" value={money(sum(["approved"]))} hint="Collect from vendors" />
        <StatCard tone="blue" label="Paid out" value={money(sum(["paid"]))} hint="All time (last 200 sales)" />
      </div>

      <Panel title="Top vendors · last 30 days">
        {leaderboard.length ? (
          <ul className="space-y-3 p-5">
            {leaderboard.map((v) => (
              <li key={v.name} className="grid grid-cols-[120px_1fr_80px] items-center gap-3 text-sm sm:grid-cols-[180px_1fr_110px]">
                <span className="truncate font-semibold">{v.name}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <span className="block h-full rounded-full bg-brand-600" style={{ width: `${(v.clicks / maxClicks) * 100}%` }} />
                </span>
                <span className="text-right text-xs text-slate-500">{v.clicks} clicks · {v.sales} sales</span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="No clicks yet" text="When visitors click products on the Deals page, the traffic shows up here." />
        )}
      </Panel>

      <SalesTable sales={rows} />
    </div>
  );
}
