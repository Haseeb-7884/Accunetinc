import type { Metadata } from "next";
import { PageTitle, StatCard } from "../../components/dashboard/ui";
import { requireAdmin } from "../../lib/auth";
import { money } from "../../lib/format";
import { createClient } from "../../lib/supabase/server";
import CommissionTable, { type CommissionVendor } from "./CommissionTable";

export const metadata: Metadata = { title: "Commission" };

type Row = {
  id: string; company: string; email: string; status: string; commission_rate: number;
  products: { id: string; title: string; price: number | null; currency: string; status: string; commission_rate: number | null }[];
  conversions: { amount: number; commission: number; status: string }[];
};

export default async function CommissionsPage() {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db
    .from("vendors")
    .select("id, company, email, status, commission_rate, products(id, title, price, currency, status, commission_rate), conversions(amount, commission, status)")
    .in("status", ["approved", "suspended", "pending"])
    .order("company");

  const vendors: CommissionVendor[] = ((data ?? []) as unknown as Row[]).map((v) => {
    const sum = (st: string, k: "amount" | "commission") => v.conversions.filter((c) => c.status === st).reduce((a, c) => a + Number(c[k]), 0);
    const valid = v.conversions.filter((c) => c.status !== "rejected");
    return {
      id: v.id, company: v.company, email: v.email, status: v.status, rate: Number(v.commission_rate),
      products: v.products.filter((p) => p.status !== "archived").map((p) => ({ ...p, commission_rate: p.commission_rate === null ? null : Number(p.commission_rate) })),
      sales: valid.reduce((a, c) => a + Number(c.amount), 0),
      orders: valid.length,
      pending: sum("pending", "commission"),
      approved: sum("approved", "commission"),
      paid: sum("paid", "commission"),
    };
  });

  const total = (k: "pending" | "approved" | "paid" | "sales") => vendors.reduce((a, v) => a + v[k], 0);
  const active = vendors.filter((v) => v.status === "approved");
  const avg = active.length ? active.reduce((a, v) => a + v.rate, 0) / active.length : 0;

  return (
    <div className="space-y-6">
      <PageTitle title="Commission" text="Set the commission each vendor pays you, override it per product, and settle what's owed." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon="chart" label="Average rate" value={`${avg.toFixed(1)}%`} hint={`${active.length} approved vendor${active.length === 1 ? "" : "s"}`} />
        <StatCard icon="review" label="Awaiting approval" value={money(total("pending"))} hint="Reported, not yet checked" />
        <StatCard tone="gold" icon="money" label="Approved, unpaid" value={money(total("approved"))} hint="Vendors owe you this" />
        <StatCard tone="blue" icon="money" label="Collected" value={money(total("paid"))} hint={`From ${money(total("sales"))} in sales`} />
      </div>
      <CommissionTable vendors={vendors} />
    </div>
  );
}
