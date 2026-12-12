import type { Metadata } from "next";
import { PageTitle, StatCard } from "../../components/dashboard/ui";
import { requireAdmin } from "../../lib/auth";
import { daysAgo } from "../../lib/format";
import type { Service } from "../../lib/services";
import { createClient } from "../../lib/supabase/server";
import ServicesManager, { AddServiceButton, type TrackedService } from "./ServicesManager";

export const metadata: Metadata = { title: "Services" };

export default async function ServicesPage() {
  await requireAdmin();
  const db = await createClient();
  const [{ data: services, error }, { data: enquiries }] = await Promise.all([
    db.from("services").select("*").order("sort").order("created_at"),
    db.from("submissions").select("category, status, created_at").eq("type", "contact").not("category", "is", null).order("created_at", { ascending: false }).limit(5000),
  ]);

  const since = daysAgo(30);
  const rows: TrackedService[] = ((services ?? []) as Service[]).map((s) => {
    const mine = (enquiries ?? []).filter((e) => (e.category ?? "").toLowerCase() === s.title.toLowerCase());
    return {
      ...s,
      enquiries: mine.length,
      recent: mine.filter((e) => e.created_at >= since).length,
      open: mine.filter((e) => e.status === "new" || e.status === "in_progress" || e.status === "waiting").length,
      last: mine[0]?.created_at ?? null,
    };
  });
  const total = rows.reduce((a, r) => a + r.enquiries, 0);
  const recent = rows.reduce((a, r) => a + r.recent, 0);
  const top = [...rows].sort((a, b) => b.recent - a.recent)[0];

  return (
    <div className="space-y-6">
      <PageTitle title="Services" text="Manage the services shown on the website and track the enquiries each one brings in." action={<AddServiceButton />} />
      {error ? (
        <div className="rounded-xl bg-amber-50 px-5 py-4 text-sm text-amber-800 ring-1 ring-amber-200">
          The services table isn&apos;t set up yet. Run the updated <code className="font-mono">supabase/schema.sql</code> in the Supabase SQL editor, then refresh.
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon="box" label="Live services" value={rows.filter((r) => r.active).length} hint={`${rows.length} in total`} />
            <StatCard icon="mail" label="Enquiries" value={total} hint="All time, from the contact form" />
            <StatCard tone="blue" icon="chart" label="Last 30 days" value={recent} hint="New enquiries" />
            <StatCard tone="gold" icon="review" label="Most requested" value={top && top.recent ? top.title : "—"} hint={top && top.recent ? `${top.recent} enquiries this month` : "No enquiries yet"} />
          </div>
          <ServicesManager services={rows} />
        </>
      )}
    </div>
  );
}
