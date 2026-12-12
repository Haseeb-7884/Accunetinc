import Link from "next/link";
import Badge from "../components/dashboard/Badge";
import { Empty, PageTitle, Panel, StatCard } from "../components/dashboard/ui";
import { requireAdmin } from "../lib/auth";
import { createClient } from "../lib/supabase/server";
import { daysAgo, money, timeAgo } from "../lib/format";

export default async function AdminOverview() {
  const session = await requireAdmin();
  const db = await createClient();
  const since = daysAgo(30);
  const count = { count: "exact" as const, head: true };

  const [newTickets, newMessages, newBookings, pendingVendors, pendingProducts, clicks, sales, recent] = await Promise.all([
    db.from("submissions").select("id", count).eq("type", "ticket").eq("status", "new"),
    db.from("submissions").select("id", count).eq("type", "contact").eq("status", "new"),
    db.from("submissions").select("id", count).eq("type", "booking").eq("status", "new"),
    db.from("vendors").select("id", count).eq("status", "pending"),
    db.from("products").select("id", count).eq("status", "pending"),
    db.from("clicks").select("id", count).gte("created_at", since),
    db.from("conversions").select("amount, commission, status").gte("created_at", since),
    db.from("submissions").select("id, ref, type, name, subject, status, priority, created_at").order("created_at", { ascending: false }).limit(8),
  ]);

  const saleRows = sales.data ?? [];
  const revenue = saleRows.filter((s) => s.status !== "rejected").reduce((a, s) => a + Number(s.amount), 0);
  const commission = saleRows.filter((s) => s.status !== "rejected").reduce((a, s) => a + Number(s.commission), 0);

  return (
    <div className="space-y-8">
      <PageTitle title={`Welcome back, ${session.name}`} text="Here's what needs your attention today." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard tone="blue" icon="ticket" label="New tickets" value={newTickets.count ?? 0} hint="Help desk" href="/admin/inbox?type=ticket&status=new" />
        <StatCard icon="mail" label="New messages" value={newMessages.count ?? 0} hint="Contact form" href="/admin/inbox?type=contact&status=new" />
        <StatCard tone="gold" icon="cart" label="New bookings" value={newBookings.count ?? 0} hint="Remote support orders" href="/admin/inbox?type=booking&status=new" />
        <StatCard icon="review" label="Awaiting review" value={(pendingVendors.count ?? 0) + (pendingProducts.count ?? 0)} hint={`${pendingVendors.count ?? 0} vendors · ${pendingProducts.count ?? 0} products`} href="/admin/vendors?status=pending" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon="click" label="Affiliate clicks" value={clicks.count ?? 0} hint="Last 30 days" href="/admin/sales" />
        <StatCard icon="chart" label="Vendor sales" value={money(revenue)} hint={`${saleRows.length} orders · last 30 days`} href="/admin/sales" />
        <StatCard icon="money" label="Commission earned" value={money(commission)} hint="Last 30 days, excluding rejected" href="/admin/sales" />
      </div>

      <Panel title="Latest submissions" action={<Link href="/admin/inbox" className="text-sm font-semibold text-brand-700 hover:underline">Open inbox →</Link>}>
        {recent.data?.length ? (
          <ul className="divide-y divide-slate-100">
            {recent.data.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/inbox?open=${r.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50">
                  <Badge value={r.type} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{r.subject || "(no subject)"}</span>
                    <span className="block truncate text-xs text-slate-500">{r.name} · {r.ref}</span>
                  </span>
                  {r.priority && r.type === "ticket" && <Badge value={r.priority} className="max-sm:hidden" />}
                  <Badge value={r.status} />
                  <span className="w-16 text-right text-xs text-slate-400 max-sm:hidden">{timeAgo(r.created_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="No submissions yet" text="Contact messages, help desk tickets and bookings from the website will appear here." />
        )}
      </Panel>
    </div>
  );
}
