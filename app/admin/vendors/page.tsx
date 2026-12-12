import type { Metadata } from "next";
import { PageTitle, Tabs } from "../../components/dashboard/ui";
import { requireAdmin } from "../../lib/auth";
import { createClient } from "../../lib/supabase/server";
import VendorsView, { type AdminVendor } from "./VendorsView";
import AddVendor from "./AddVendor";

export const metadata: Metadata = { title: "Vendors" };
const STATUSES = ["", "pending", "approved", "suspended", "rejected"];

export default async function VendorsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const status = STATUSES.includes(params.status ?? "") ? params.status ?? "" : "";
  const db = await createClient();

  let query = db.from("vendors").select("*, products(count), conversions(commission, status)").order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);
  const [{ data }, all] = await Promise.all([query, db.from("vendors").select("status")]);
  const counts = (all.data ?? []).reduce<Record<string, number>>((a, v) => ({ ...a, [v.status]: (a[v.status] ?? 0) + 1, "": (a[""] ?? 0) + 1 }), {});

  return (
    <div className="space-y-6">
      <PageTitle title="Vendors" text="Review partner applications, set commission rates and manage vendor access." action={<AddVendor />} />
      <Tabs base="/admin/vendors" param="status" active={status} params={{}} items={STATUSES.map((s) => ({ value: s, label: s ? s[0].toUpperCase() + s.slice(1) : "All", count: counts[s] ?? 0 }))} />
      <VendorsView vendors={(data ?? []) as AdminVendor[]} />
    </div>
  );
}
