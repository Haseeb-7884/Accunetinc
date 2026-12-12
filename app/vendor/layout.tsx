import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import DashboardShell, { type NavItem } from "../components/dashboard/DashboardShell";
import UserChip from "../components/dashboard/UserChip";
import HeaderActions, { type Notice } from "../components/dashboard/HeaderActions";
import { money } from "../lib/format";
import { SetupNotice, Skeleton } from "../components/dashboard/ui";
import { requireVendor } from "../lib/auth";
import { createClient } from "../lib/supabase/server";
import { isSupabaseConfigured } from "../lib/supabase/env";

export const metadata: Metadata = { title: { default: "Vendor", template: "%s · Vendor | Accunet" }, robots: { index: false } };

const NAV: NavItem[] = [
  { href: "/vendor", label: "Overview", icon: "home", hint: "Clicks, sales & links", group: "Main" },
  { href: "/vendor/products", label: "Products", icon: "products", hint: "Add & manage listings", group: "Store" },
  { href: "/vendor/sales", label: "Sales & commission", icon: "sales", hint: "Report and track sales", group: "Store" },
  { href: "/vendor/profile", label: "Company profile", icon: "profile", hint: "Your business details", group: "Account" },
];

async function VendorFrame({ children }: { children: ReactNode }) {
  const s = await requireVendor();
  let nav = NAV;
  let notices: Notice[] = [];
  if (s.vendor?.status === "approved") {
    const db = await createClient();
    const [{ count }, products, sales] = await Promise.all([
      db.from("products").select("id", { count: "exact", head: true }).eq("vendor_id", s.vendor.id).eq("status", "pending"),
      db.from("products").select("id, title, status, updated_at").eq("vendor_id", s.vendor.id).in("status", ["active", "rejected"]).order("updated_at", { ascending: false }).limit(5),
      db.from("conversions").select("id, amount, commission, status, created_at").eq("vendor_id", s.vendor.id).order("created_at", { ascending: false }).limit(5),
    ]);
    nav = NAV.map((n) => (n.href === "/vendor/products" ? { ...n, badge: count ?? undefined } : n));
    notices = [
      ...(products.data ?? []).map((p) => ({ id: `p${p.id}`, title: p.status === "active" ? "Product approved" : "Product not approved", text: p.title, href: "/vendor/products", at: p.updated_at, tone: p.status === "active" ? ("green" as const) : ("red" as const) })),
      ...(sales.data ?? []).map((c) => ({ id: `c${c.id}`, title: `Sale ${c.status}`, text: `${money(c.amount)} sale · ${money(c.commission)} commission`, href: "/vendor/sales", at: c.created_at, tone: "gold" as const })),
    ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10);
  }
  return (
    <DashboardShell title="Vendor" nav={nav} user={<UserChip name={s.vendor?.company ?? s.name} email={s.email} role="Vendor" />} actions={<HeaderActions name={s.vendor?.company ?? s.name} email={s.email} role="Vendor" notices={notices} />}>
      <Suspense fallback={<Skeleton />}>{children}</Suspense>
    </DashboardShell>
  );
}

export default function VendorLayout({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured()) {
    return <DashboardShell title="Vendor" nav={NAV} user={null}><SetupNotice /></DashboardShell>;
  }
  return (
    <Suspense fallback={<DashboardShell title="Vendor" nav={NAV} user={null}><Skeleton /></DashboardShell>}>
      <VendorFrame>{children}</VendorFrame>
    </Suspense>
  );
}
