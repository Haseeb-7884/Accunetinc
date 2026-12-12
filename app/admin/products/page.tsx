import type { Metadata } from "next";
import { PageTitle, Tabs } from "../../components/dashboard/ui";
import { requireAdmin } from "../../lib/auth";
import { createClient } from "../../lib/supabase/server";
import ProductsReview, { type ReviewProduct } from "./ProductsReview";
import AddProduct, { type VendorOption } from "./AddProduct";

export const metadata: Metadata = { title: "Products" };
const STATUSES = ["", "pending", "active", "rejected", "archived"];

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const status = STATUSES.includes(params.status ?? "") ? params.status ?? "" : "";
  const db = await createClient();
  let query = db.from("products").select("*, vendors(company, commission_rate), clicks(count)").order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);
  const [{ data }, all, vendors] = await Promise.all([query, db.from("products").select("status"), db.from("vendors").select("id, company, commission_rate").eq("status", "approved").order("company")]);
  const counts = (all.data ?? []).reduce<Record<string, number>>((a, v) => ({ ...a, [v.status]: (a[v.status] ?? 0) + 1, "": (a[""] ?? 0) + 1 }), {});

  return (
    <div className="space-y-6">
      <PageTitle title="Products" text="Approve vendor products, or add your own, before they go live on the Deals page." action={<AddProduct vendors={(vendors.data ?? []) as VendorOption[]} />} />
      <Tabs base="/admin/products" param="status" active={status} params={{}} items={STATUSES.map((s) => ({ value: s, label: s ? s[0].toUpperCase() + s.slice(1) : "All", count: counts[s] ?? 0 }))} />
      <ProductsReview products={(data ?? []) as ReviewProduct[]} />
    </div>
  );
}
