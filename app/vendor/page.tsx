import Link from "next/link";
import { Empty, PageTitle, Panel, StatCard } from "../components/dashboard/ui";
import Badge from "../components/dashboard/Badge";
import CopyButton from "../components/dashboard/CopyButton";
import { requireVendor } from "../lib/auth";
import { createClient } from "../lib/supabase/server";
import { daysAgo, money } from "../lib/format";
import { SITE } from "../lib/site";
import VendorGate from "./VendorGate";
import I from "../components/ui/I";

export default async function VendorOverview() {
  const session = await requireVendor();
  const gate = <VendorGate session={session} />;
  if (session.vendor?.status !== "approved") return gate;
  const vendor = session.vendor;
  const db = await createClient();

  const [{ data: products }, clicks, { data: sales }] = await Promise.all([
    db.from("products").select("id, title, code, status").eq("vendor_id", vendor.id).order("created_at", { ascending: false }),
    db.from("clicks").select("id", { count: "exact", head: true }).eq("vendor_id", vendor.id).gte("created_at", daysAgo(30)),
    db.from("conversions").select("amount, commission, status").eq("vendor_id", vendor.id),
  ]);
  const valid = (sales ?? []).filter((s) => s.status !== "rejected");
  const owed = valid.filter((s) => s.status !== "paid").reduce((a, s) => a + Number(s.commission), 0);
  const revenue = valid.reduce((a, s) => a + Number(s.amount), 0);
  const live = (products ?? []).filter((p) => p.status === "active");

  return (
    <div className="space-y-8">
      <PageTitle
        title={`Hi, ${vendor.contact_name.split(" ")[0]}`}
        text={`${vendor.company} · ${vendor.commission_rate}% commission`}
        action={<Link href="/vendor/products?new=1" className="inline-flex items-center gap-1.5 rounded-md bg-gold-500 px-4 py-2.5 text-sm font-bold text-brand-900 hover:bg-gold-400"><I name="plus" />Add product</Link>}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard tone="blue" icon="click" label="Clicks sent to you" value={clicks.count ?? 0} hint="Last 30 days" />
        <StatCard icon="chart" label="Sales from Accunet" value={money(revenue)} hint={`${valid.length} orders`} href="/vendor/sales" />
        <StatCard tone="gold" icon="money" label="Commission due" value={money(owed)} hint="Pending + approved" href="/vendor/sales" />
        <StatCard icon="box" label="Live products" value={`${live.length}/${products?.length ?? 0}`} hint="Approved / total" href="/vendor/products" />
      </div>

      <Panel title="Your affiliate links" action={<Link href="/vendor/products" className="text-sm font-semibold text-brand-700 hover:underline">Manage →</Link>}>
        {products?.length ? (
          <ul className="divide-y divide-slate-100">
            {products.slice(0, 8).map((p) => {
              const link = `${SITE.url}/go/${p.code}`;
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{p.title}</span>
                    <span className="block truncate font-mono text-xs text-slate-500">{link}</span>
                  </span>
                  <Badge value={p.status} />
                  {p.status === "active" && <CopyButton text={link} />}
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty title="Add your first product" text="Products go live on our Deals page after a quick review." action={<Link href="/vendor/products?new=1" className="inline-flex items-center gap-1.5 rounded-md bg-brand-700 px-4 py-2 text-sm font-bold text-white"><I name="plus" />Add product</Link>} />
        )}
      </Panel>
    </div>
  );
}
