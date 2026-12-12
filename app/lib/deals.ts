import { cacheLife, cacheTag } from "next/cache";
import "server-only";
import { createAdminClient, isAdminClientConfigured } from "./supabase/admin";

export type Deal = {
  id: string;
  code: string;
  title: string;
  description: string | null;
  category: string | null;
  price: number | null;
  currency: string;
  image_url: string | null;
  featured: boolean;
  vendors: { company: string } | null;
  attributes?: { name: string; type: "color" | "text"; values: string[] }[] | null;
};

/** Live products for the Deals page. Cached and refreshed whenever an admin or vendor changes a product. */
export async function getDeals(): Promise<Deal[]> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  if (!isAdminClientConfigured()) return [];
  // Server-only read: visitors never query the vendors table directly.
  const db = createAdminClient();
  // Falls back to the older column list if the product options update hasn't been run yet.
  const query = (cols: string) =>
    db.from("products").select(cols).eq("status", "active").order("featured", { ascending: false }).order("created_at", { ascending: false }).limit(120);
  const base = "id, code, title, description, category, price, currency, image_url, featured, vendor_id, vendors(company, status)";
  let { data, error } = await query(`${base}, attributes`);
  if (error) ({ data, error } = await query(base));
  if (error) {
    console.error("deals query failed", error.message);
    return [];
  }
  // Only Accunet's own products and products from approved vendors are shown.
  type Row = Deal & { vendor_id: string | null; vendors: { company: string; status: string } | null };
  return ((data ?? []) as unknown as Row[])
    .filter((d) => !d.vendor_id || d.vendors?.status === "approved")
    .map((d) => {
      const { vendor_id, vendors, ...rest } = d;
      void vendor_id;
      return { ...rest, vendors: vendors ? { company: vendors.company } : null };
    });
}
