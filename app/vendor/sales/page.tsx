import type { Metadata } from "next";
import Badge from "../../components/dashboard/Badge";
import CopyButton from "../../components/dashboard/CopyButton";
import { Empty, PageTitle, Panel, StatCard } from "../../components/dashboard/ui";
import { requireVendor } from "../../lib/auth";
import { createClient } from "../../lib/supabase/server";
import { money, shortDate } from "../../lib/format";
import { SITE } from "../../lib/site";
import VendorGate from "../VendorGate";
import ReportSaleForm from "./ReportSaleForm";

export const metadata: Metadata = { title: "Sales & commission" };

export default async function VendorSalesPage() {
  const session = await requireVendor();
  if (session.vendor?.status !== "approved") return <VendorGate session={session} />;
  const vendor = session.vendor;
  const db = await createClient();
  const [{ data: sales }, { data: products }] = await Promise.all([
    db.from("conversions").select("*, products(title)").eq("vendor_id", vendor.id).order("created_at", { ascending: false }).limit(200),
    db.from("products").select("id, title").eq("vendor_id", vendor.id).order("title"),
  ]);
  const rows = sales ?? [];
  const total = (s: string[]) => rows.filter((r) => s.includes(r.status)).reduce((a, r) => a + Number(r.commission), 0);
  const postback = `${SITE.url}/api/postback?key=${vendor.api_key}&click_id={CLICK_ID}&order_id={ORDER_ID}&amount={AMOUNT}`;

  return (
    <div className="space-y-8">
      <PageTitle title="Sales & commission" text="Report sales that came from Accunet links. Commission is reviewed by our team, then invoiced." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Pending review" value={money(total(["pending"]))} />
        <StatCard tone="gold" label="Approved, due" value={money(total(["approved"]))} />
        <StatCard tone="blue" label="Paid" value={money(total(["paid"]))} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Panel title="Your sales">
          {rows.length ? (
            <ul className="divide-y divide-slate-100">
              {rows.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">Order {s.order_ref ?? "—"}</span>
                    <span className="block text-xs text-slate-500">{shortDate(s.created_at)} · {s.products?.title ?? "Product not set"} · via {s.source}</span>
                  </span>
                  <span className="text-right">
                    <span className="block font-semibold">{money(s.commission)}</span>
                    <span className="block text-xs text-slate-500">of {money(s.amount)} ({s.commission_rate}%)</span>
                  </span>
                  <Badge value={s.status} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No sales yet" text="When a customer buys after clicking an Accunet link, report it here or set up the automatic postback." />
          )}
        </Panel>

        <div className="space-y-6">
          <ReportSaleForm products={products ?? []} />
          <Panel title="Automatic reporting (postback)">
            <div className="space-y-3 p-5 text-sm">
              <p className="text-slate-600">
                Every Accunet link adds <code className="rounded bg-slate-100 px-1">click_id</code> to your product URL. Call this link from your checkout when an order
                is paid, replacing the values in braces:
              </p>
              <p className="break-all rounded-lg bg-slate-50 p-3 font-mono text-xs">{postback}</p>
              <CopyButton text={postback} label="Copy postback URL" />
              <p className="text-xs text-slate-500">Keep this link private: it contains your secret key.</p>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
