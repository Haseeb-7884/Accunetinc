import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import DashboardShell, { type NavItem } from "../components/dashboard/DashboardShell";
import UserChip from "../components/dashboard/UserChip";
import HeaderActions, { type Notice } from "../components/dashboard/HeaderActions";
import { money } from "../lib/format";
import { SetupNotice, Skeleton } from "../components/dashboard/ui";
import { requireAdmin } from "../lib/auth";
import { createClient } from "../lib/supabase/server";
import { isSupabaseConfigured } from "../lib/supabase/env";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin | Accunet" }, robots: { index: false } };

const NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "home", hint: "Today at a glance", group: "Main" },
  { href: "/admin/inbox", label: "Inbox", icon: "inbox", hint: "Tickets, bookings, mail", group: "Manage" },
  { href: "/admin/vendors", label: "Vendors", icon: "vendors", hint: "Applications & partners", group: "Manage" },
  { href: "/admin/products", label: "Products", icon: "products", hint: "Review & feature", group: "Manage" },
  { href: "/admin/services", label: "Services", icon: "grid", hint: "Website services & enquiries", group: "Manage" },
  { href: "/admin/commissions", label: "Commission", icon: "percent", hint: "Rates & payouts per vendor", group: "Affiliate" },
  { href: "/admin/sales", label: "Clicks & sales", icon: "sales", hint: "Affiliate performance", group: "Affiliate" },
  { href: "/admin/system", label: "Site management", icon: "server", hint: "Supabase & Cloudinary status", group: "hidden" },
];

/** Loads the admin and the "needs attention" counts shown as sidebar badges. */
async function AdminFrame({ children }: { children: ReactNode }) {
  const s = await requireAdmin();
  const db = await createClient();
  const head = { count: "exact" as const, head: true };
  const [inbox, vendors, products, recentSubs, recentVendors, recentProducts, recentSales] = await Promise.all([
    db.from("submissions").select("id", head).eq("status", "new"),
    db.from("vendors").select("id", head).eq("status", "pending"),
    db.from("products").select("id", head).eq("status", "pending"),
    db.from("submissions").select("id, type, name, subject, created_at").eq("status", "new").order("created_at", { ascending: false }).limit(6),
    db.from("vendors").select("id, company, created_at").eq("status", "pending").order("created_at", { ascending: false }).limit(3),
    db.from("products").select("id, title, updated_at, vendors(company)").eq("status", "pending").order("updated_at", { ascending: false }).limit(3),
    db.from("conversions").select("id, amount, created_at, vendors(company)").eq("status", "pending").order("created_at", { ascending: false }).limit(3),
  ]);
  const typeLabel: Record<string, string> = { ticket: "New ticket", booking: "New booking", contact: "New message" };
  const notices: Notice[] = [
    ...(recentSubs.data ?? []).map((r) => ({ id: `s${r.id}`, title: typeLabel[r.type] ?? "New submission", text: `${r.name}: ${r.subject ?? ""}`, href: `/admin/inbox?open=${r.id}`, at: r.created_at, tone: r.type === "booking" ? ("gold" as const) : ("blue" as const) })),
    ...(recentVendors.data ?? []).map((v) => ({ id: `v${v.id}`, title: "Vendor application", text: v.company, href: "/admin/vendors?status=pending", at: v.created_at, tone: "green" as const })),
    ...((recentProducts.data ?? []) as unknown as { id: string; title: string; updated_at: string; vendors: { company: string } | null }[]).map((p) => ({ id: `p${p.id}`, title: "Product to review", text: `${p.title} · ${p.vendors?.company ?? ""}`, href: "/admin/products?status=pending", at: p.updated_at, tone: "gold" as const })),
    ...((recentSales.data ?? []) as unknown as { id: string; amount: number; created_at: string; vendors: { company: string } | null }[]).map((c) => ({ id: `c${c.id}`, title: "Sale reported", text: `${c.vendors?.company ?? "Vendor"} · ${money(c.amount)}`, href: "/admin/sales", at: c.created_at, tone: "green" as const })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10);
  const badges: Record<string, number | null> = { "/admin/inbox": inbox.count, "/admin/vendors": vendors.count, "/admin/products": products.count };
  const nav = NAV.map((n) => ({ ...n, badge: badges[n.href] ?? undefined }));

  return (
    <DashboardShell title="Admin" nav={nav} user={<UserChip name={s.name} email={s.email} role="Admin" />} actions={<HeaderActions name={s.name} email={s.email} role="Admin" notices={notices} extraLinks={[{ href: "/admin/system", label: "Site management", icon: "server" }]} />}>
      <Suspense fallback={<Skeleton />}>{children}</Suspense>
    </DashboardShell>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured()) {
    return <DashboardShell title="Admin" nav={NAV} user={null}><SetupNotice /></DashboardShell>;
  }
  return (
    <Suspense fallback={<DashboardShell title="Admin" nav={NAV} user={null}><Skeleton /></DashboardShell>}>
      <AdminFrame>{children}</AdminFrame>
    </Suspense>
  );
}
