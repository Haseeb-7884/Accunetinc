import type { Metadata } from "next";
import { PageTitle } from "../../components/dashboard/ui";
import { requireVendor } from "../../lib/auth";
import { createClient } from "../../lib/supabase/server";
import { SITE } from "../../lib/site";
import VendorGate from "../VendorGate";
import ProductManager, { type VendorProduct } from "./ProductManager";

export const metadata: Metadata = { title: "Products" };

export default async function VendorProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const session = await requireVendor();
  if (session.vendor?.status !== "approved") return <VendorGate session={session} />;
  const { new: isNew } = await searchParams;
  const db = await createClient();
  const { data } = await db.from("products").select("*, clicks(count)").eq("vendor_id", session.vendor.id).order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <PageTitle title="Products" text="Add products with a photo and your product page link. Each one gets its own Accunet affiliate link." />
      <ProductManager products={(data ?? []) as VendorProduct[]} siteUrl={SITE.url} startOpen={isNew === "1"} defaultRate={session.vendor.commission_rate} />
    </div>
  );
}
