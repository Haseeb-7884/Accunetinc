"use server";

import { createAdminClient, isAdminClientConfigured } from "../lib/supabase/admin";
import { isRateLimited } from "../lib/rateLimit";
import { isStatus, type PayChoice, type Status, type TimelineEntry } from "../lib/tracking";

/** What a customer may see about their own request. Internal notes are never included. */
export type Tracked = {
  ref: string;
  type: "contact" | "ticket" | "booking";
  subject: string;
  status: Status;
  createdAt: string;
  updatedAt: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  plan: string | null;
  amount: number | null;
  paymentStatus: string;
  payChoice: PayChoice | null;
  preferredTime: string | null;
  timeline: TimelineEntry[];
};

export type TrackResult = { ok: true; item: Tracked } | { ok: false; error: string };

const REF_RE = /^[A-Z]{3}-\d{6}-[A-Z0-9]{4,6}$/;
const NOT_FOUND = "We couldn't find that booking number. Please check it and try again.";

/**
 * Finds a request by its booking number alone. Because no email is asked for, personal
 * details are masked (see toTracked) and lookups are rate limited.
 */
async function find(refIn: string) {
  const ref = String(refIn ?? "").trim().toUpperCase().slice(0, 24);
  if (!REF_RE.test(ref)) return { error: NOT_FOUND } as const;
  if (!isAdminClientConfigured()) return { error: "Tracking is not available right now. Please email us with your reference." } as const;
  const db = createAdminClient();
  const { data, error } = await db.from("submissions").select("*").eq("ref", ref).maybeSingle();
  if (error) {
    console.error("track lookup failed", error.message);
    return { error: "We couldn't look that up just now. Please try again in a minute." } as const;
  }
  if (!data) return { error: NOT_FOUND } as const;
  return { db, row: data } as const;
}

/** "usman@gmail.com" → "us•••@gmail.com" */
const maskEmail = (e: string) => {
  const [user, domain] = e.split("@");
  return domain ? `${user.slice(0, 2)}•••@${domain}` : "•••";
};
/** "+923306007684" → "••• 7684" */
const maskPhone = (p: string) => {
  const digits = p.replace(/\D/g, "");
  return digits.length > 4 ? `••• ${digits.slice(-4)}` : "•••";
};
/** "Muhammad Usman" → "Muhammad U." */
const shortName = (n: string) => {
  const [first, ...rest] = n.trim().split(/\s+/);
  return rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first;
};

function toTracked(r: Record<string, unknown>): Tracked {
  const meta = (r.meta ?? {}) as Record<string, unknown>;
  const raw = Array.isArray(meta.timeline) ? (meta.timeline as TimelineEntry[]) : [];
  const timeline = raw
    .filter((t) => t && isStatus(t.status) && typeof t.at === "string")
    .map((t) => ({ status: t.status, at: t.at, by: t.by, ...(t.note ? { note: String(t.note).slice(0, 2000) } : {}) }));
  if (!timeline.length) timeline.push({ status: "new", at: String(r.created_at), by: "system" });
  return {
    ref: String(r.ref),
    type: r.type as Tracked["type"],
    subject: String(r.subject ?? "Your request"),
    status: isStatus(r.status) ? r.status : "new",
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at ?? r.created_at),
    name: shortName(String(r.name ?? "")),
    email: maskEmail(String(r.email ?? "")),
    phone: r.phone ? maskPhone(String(r.phone)) : null,
    company: (r.company as string) || null,
    plan: (r.plan_id as string) || null,
    amount: r.amount === null || r.amount === undefined ? null : Number(r.amount),
    paymentStatus: String(r.payment_status ?? "unpaid"),
    payChoice: meta.pay_choice === "now" || meta.pay_choice === "later" ? meta.pay_choice : null,
    preferredTime: (meta.preferred_time as string) || null,
    timeline,
  };
}

/** "Track my request": booking number → status, history and notes from the team. */
export async function trackRequest(ref: string): Promise<TrackResult> {
  if (await isRateLimited("track", 15, 10 * 60_000)) return { ok: false, error: "Too many lookups in a short time. Please wait a few minutes." };
  const found = await find(ref);
  if ("error" in found) return { ok: false, error: found.error! };
  return { ok: true, item: toTracked(found.row) };
}

/** The customer chooses to pay now (priority) or later, right after booking or from the tracking page. */
export async function setPayChoice(ref: string, choice: PayChoice): Promise<TrackResult> {
  if (choice !== "now" && choice !== "later") return { ok: false, error: "Please choose an option." };
  if (await isRateLimited("paychoice", 20, 10 * 60_000)) return { ok: false, error: "Too many changes in a short time. Please wait a few minutes." };
  const found = await find(ref);
  if ("error" in found) return { ok: false, error: found.error! };
  const { db, row } = found;
  if (row.type !== "booking") return { ok: false, error: "Only bookings have a payment option." };
  if (row.payment_status === "paid") return { ok: true, item: toTracked(row) };

  const meta = { ...(row.meta ?? {}) } as Record<string, unknown>;
  if (meta.pay_choice !== choice) {
    const timeline = Array.isArray(meta.timeline) ? [...(meta.timeline as TimelineEntry[])] : [];
    timeline.push({
      status: isStatus(row.status) ? row.status : "new",
      at: new Date().toISOString(),
      by: "customer",
      note: choice === "now" ? "Chose to pay now (priority booking)." : "Chose to pay later (standard booking).",
    });
    meta.pay_choice = choice;
    meta.timeline = timeline.slice(-50);
    const { error } = await db.from("submissions").update({ meta, updated_at: new Date().toISOString() }).eq("id", row.id);
    if (error) {
      console.error("pay choice failed", error.message);
      return { ok: false, error: "We couldn't save that just now. Please try again." };
    }
  }
  return { ok: true, item: toTracked({ ...row, meta }) };
}
