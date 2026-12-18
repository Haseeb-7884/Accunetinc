import type { Metadata } from "next";
import { PageTitle, Tabs } from "../../components/dashboard/ui";
import { requireAdmin } from "../../lib/auth";
import { createClient } from "../../lib/supabase/server";
import InboxView, { type Submission } from "./InboxView";
import { STATUSES as TRACK_STATUSES } from "../../lib/tracking";

export const metadata: Metadata = { title: "Inbox" };

const TYPES = [
  { value: "", label: "All" },
  { value: "ticket", label: "Tickets" },
  { value: "booking", label: "Bookings" },
  { value: "contact", label: "Messages" },
];
const STATUSES = ["", ...TRACK_STATUSES];

export default async function InboxPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const type = TYPES.some((t) => t.value === params.type) ? params.type ?? "" : "";
  const status = (STATUSES as string[]).includes(params.status ?? "") ? params.status ?? "" : "";
  const q = (params.q ?? "").trim().slice(0, 80);

  const db = await createClient();
  let query = db.from("submissions").select("*").order("created_at", { ascending: false }).limit(200);
  if (type) query = query.eq("type", type);
  if (status) query = query.eq("status", status);
  if (q) {
    const safe = q.replace(/[%,()]/g, " ");
    query = query.or(`name.ilike.%${safe}%,email.ilike.%${safe}%,subject.ilike.%${safe}%,ref.ilike.%${safe}%`);
  }

  const [{ data }, counts] = await Promise.all([
    query,
    db.from("submissions").select("type").eq("status", "new"),
  ]);
  const newByType = (counts.data ?? []).reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.type]: (acc[r.type] ?? 0) + 1, "": (acc[""] ?? 0) + 1 }), {});

  return (
    <div className="space-y-6">
      <PageTitle title="Inbox" text="Every contact message, help desk ticket and support booking from the website." />
      <Tabs base="/admin/inbox" param="type" active={type} params={{ status, q }} items={TYPES.map((t) => ({ ...t, count: newByType[t.value] }))} />
      <InboxView rows={(data ?? []) as Submission[]} openId={params.open} status={status} q={q} type={type} />
    </div>
  );
}
