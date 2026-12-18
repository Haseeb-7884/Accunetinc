"use server";

import { refresh, updateTag } from "next/cache";
import { getSession } from "../lib/auth";
import { createClient } from "../lib/supabase/server";
import { createAdminClient, isAdminClientConfigured } from "../lib/supabase/admin";
import { SITE } from "../lib/site";
import { isStatus, type Status, type TimelineEntry } from "../lib/tracking";
import { missingOptionColumns, parseAttributes, parseGallery, withoutOptions } from "../lib/productOptions";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const PAYMENT_STATUS = ["unpaid", "paid", "refunded"];
const PRODUCT_STATUS = ["pending", "active", "rejected", "archived"];
const SALE_STATUS = ["pending", "approved", "paid", "rejected"];

async function adminDb() {
  const s = await getSession();
  if (!s || s.role !== "admin") throw new Error("Not allowed");
  return createClient(); // row level security also checks is_admin()
}

function fail(e: unknown): ActionResult {
  return { ok: false, error: e instanceof Error && e.message === "Not allowed" ? "You don't have permission to do that." : "Something went wrong. Please try again." };
}

const rate = (v: FormDataEntryValue | null) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 90 ? Math.round(n * 100) / 100 : null;
};

// ───────────── Inbox ─────────────
/**
 * Updates a request. A status change or a note for the customer is added to the request's
 * history (meta.timeline), which the customer sees on the "Track my request" page.
 */
export async function updateSubmission(
  id: string,
  patch: { status?: string; payment_status?: string; admin_notes?: string; customer_note?: string },
): Promise<ActionResult> {
  try {
    const db = await adminDb();
    const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.status && isStatus(patch.status)) row.status = patch.status;
    if (patch.payment_status && PAYMENT_STATUS.includes(patch.payment_status)) row.payment_status = patch.payment_status;
    if (patch.admin_notes !== undefined) row.admin_notes = patch.admin_notes.slice(0, 5000);

    const note = patch.customer_note?.trim().slice(0, 2000) ?? "";
    if (row.status || note || row.payment_status === "paid") {
      const { data: cur, error: readErr } = await db.from("submissions").select("status, payment_status, meta").eq("id", id).single();
      if (readErr) throw readErr;
      const meta = { ...(cur.meta ?? {}) } as Record<string, unknown>;
      const timeline = Array.isArray(meta.timeline) ? [...(meta.timeline as TimelineEntry[])] : [];
      const status = (row.status as Status | undefined) ?? (isStatus(cur.status) ? cur.status : "new");
      const changed = row.status && row.status !== cur.status;
      const paidNow = row.payment_status === "paid" && cur.payment_status !== "paid";
      if (changed || note || paidNow) {
        timeline.push({ status, at: new Date().toISOString(), by: "team", ...(note ? { note } : paidNow && !changed ? { note: "Payment received. Thank you!" } : {}) });
        meta.timeline = timeline.slice(-50);
        row.meta = meta;
      }
    }

    const { error } = await db.from("submissions").update(row).eq("id", id);
    if (error) {
      if (error.code === "23514") return { ok: false, error: "This status needs a database update. Run supabase/update-tracking.sql in Supabase first." };
      throw error;
    }
    refresh();
    return { ok: true, message: note ? "Update sent to the customer's tracking page" : "Saved" };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteSubmission(id: string): Promise<ActionResult> {
  try {
    const db = await adminDb();
    const { error } = await db.from("submissions").delete().eq("id", id);
    if (error) throw error;
    refresh();
    return { ok: true, message: "Deleted" };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Vendors ─────────────
/** Approves a vendor and emails them an invite to set a password (or links an existing account). */
export async function approveVendor(id: string, commission: number): Promise<ActionResult> {
  try {
    const db = await adminDb();
    if (!isAdminClientConfigured()) return { ok: false, error: "Add SUPABASE_SECRET_KEY to .env.local to send vendor invites." };
    const { data: vendor, error } = await db.from("vendors").select("id, email, contact_name, user_id").eq("id", id).single();
    if (error || !vendor) throw error ?? new Error("missing");

    const admin = createAdminClient();
    let userId = vendor.user_id as string | null;
    let message = "Vendor approved.";
    if (!userId) {
      const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(vendor.email, {
        data: { full_name: vendor.contact_name },
        redirectTo: `${SITE.url}/auth/confirm?next=/account/password`,
      });
      if (invited?.user) {
        userId = invited.user.id;
        message = `Approved. Invite email sent to ${vendor.email}.`;
      } else {
        // Already has an account: link it.
        const { data: existing } = await admin.from("profiles").select("id").eq("email", vendor.email).maybeSingle();
        if (!existing) return { ok: false, error: inviteError?.message ?? "Couldn't invite this email." };
        userId = existing.id;
        message = "Approved and linked to the existing account.";
      }
    }
    const { error: upd } = await admin
      .from("vendors")
      .update({ status: "approved", user_id: userId, commission_rate: rate(String(commission)) ?? 10 })
      .eq("id", id);
    if (upd) throw upd;
    updateTag("products");
    refresh();
    return { ok: true, message };
  } catch (e) {
    return fail(e);
  }
}

export async function setVendorStatus(id: string, status: "rejected" | "suspended" | "approved" | "pending"): Promise<ActionResult> {
  try {
    const db = await adminDb();
    const { error } = await db.from("vendors").update({ status }).eq("id", id);
    if (error) throw error;
    if (status !== "approved") await db.from("products").update({ status: "archived" }).eq("vendor_id", id).eq("status", "active");
    updateTag("products");
    refresh();
    return { ok: true, message: `Vendor ${status}.` };
  } catch (e) {
    return fail(e);
  }
}

export async function updateVendorTerms(id: string, f: FormData): Promise<ActionResult> {
  try {
    const db = await adminDb();
    const commission = rate(f.get("commission_rate"));
    if (commission === null) return { ok: false, error: "Commission must be between 0 and 90%." };
    const { error } = await db.from("vendors").update({ commission_rate: commission, admin_notes: String(f.get("admin_notes") ?? "").slice(0, 3000) }).eq("id", id);
    if (error) throw error;
    refresh();
    return { ok: true, message: "Saved" };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Products ─────────────
export async function setProductStatus(id: string, status: string): Promise<ActionResult> {
  try {
    if (!PRODUCT_STATUS.includes(status)) return { ok: false, error: "Unknown status." };
    const db = await adminDb();
    if (status === "active") {
      const { data: p } = await db.from("products").select("vendor_id, vendors(status)").eq("id", id).maybeSingle();
      const vendor = p?.vendors as unknown as { status: string } | null;
      if (p?.vendor_id && vendor?.status !== "approved") return { ok: false, error: "Approve this vendor first. Products only go live for approved vendors." };
    }
    const { error } = await db.from("products").update({ status }).eq("id", id);
    if (error) throw error;
    updateTag("products");
    refresh();
    return { ok: true, message: status === "active" ? "Product is live on the deals page." : `Product ${status}.` };
  } catch (e) {
    return fail(e);
  }
}

export async function setProductFeatured(id: string, featured: boolean): Promise<ActionResult> {
  try {
    const db = await adminDb();
    const { error } = await db.from("products").update({ featured }).eq("id", id);
    if (error) throw error;
    updateTag("products");
    refresh();
    return { ok: true, message: featured ? "Featured" : "Unfeatured" };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Sales ─────────────
export async function setSaleStatus(id: string, status: string): Promise<ActionResult> {
  try {
    if (!SALE_STATUS.includes(status)) return { ok: false, error: "Unknown status." };
    const db = await adminDb();
    const { error } = await db.from("conversions").update({ status }).eq("id", id);
    if (error) throw error;
    refresh();
    return { ok: true, message: `Marked ${status}.` };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Commissions ─────────────
export async function setVendorCommission(id: string, value: string): Promise<ActionResult> {
  try {
    const commission = rate(value);
    if (commission === null || value.trim() === "") return { ok: false, error: "Commission must be between 0 and 90%." };
    const db = await adminDb();
    const { error } = await db.from("vendors").update({ commission_rate: commission }).eq("id", id);
    if (error) throw error;
    refresh();
    return { ok: true, message: `Vendor rate set to ${commission}%` };
  } catch (e) {
    return fail(e);
  }
}

/** Product-level override. An empty value removes it so the vendor's rate applies. */
export async function setProductCommission(id: string, value: string): Promise<ActionResult> {
  try {
    const commission = value.trim() === "" ? null : rate(value);
    if (value.trim() !== "" && commission === null) return { ok: false, error: "Commission must be between 0 and 90%." };
    const db = await adminDb();
    const { error } = await db.from("products").update({ commission_rate: commission }).eq("id", id);
    if (error) throw error;
    refresh();
    return { ok: true, message: commission === null ? "Using the vendor rate" : `Product rate set to ${commission}%` };
  } catch (e) {
    return fail(e);
  }
}

/** Moves all of a vendor's sales from one status to the next (approve pending, or mark approved as paid). */
export async function settleVendorSales(vendorId: string, from: "pending" | "approved"): Promise<ActionResult> {
  try {
    const to = from === "pending" ? "approved" : "paid";
    const db = await adminDb();
    const { data, error } = await db.from("conversions").update({ status: to }).eq("vendor_id", vendorId).eq("status", from).select("id");
    if (error) throw error;
    refresh();
    return { ok: true, message: `${data?.length ?? 0} sale(s) marked ${to}` };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Site management ─────────────
export async function clearDealsCache(): Promise<ActionResult> {
  try {
    await adminDb();
    updateTag("products");
    refresh();
    return { ok: true, message: "Deals page refreshed" };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Adding vendors, products & services from the admin ─────────────
export type FormResult = { ok: true; message: string } | { ok: false; error: string; fields?: Record<string, string> };
const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isUrl = (v: string) => /^https?:\/\/\S+\.\S+/.test(v);

export async function createVendor(f: FormData): Promise<FormResult> {
  try {
    const db = await adminDb();
    const fields: Record<string, string> = {};
    const company = str(f, "company", 140);
    const email = str(f, "email", 200).toLowerCase();
    const commission = rate(f.get("commission_rate"));
    const website = str(f, "website", 300);
    if (company.length < 2) fields.company = "Enter the company name.";
    if (!str(f, "contact_name")) fields.contact_name = "Enter a contact name.";
    if (!isEmail(email)) fields.email = "Enter a valid email.";
    if (website && !isUrl(website)) fields.website = "Start the link with https://";
    if (commission === null) fields.commission_rate = "0 to 90%";
    if (Object.keys(fields).length) return { ok: false, error: "Please fix the highlighted fields.", fields };

    const { data: dup } = await db.from("vendors").select("id").eq("email", email).maybeSingle();
    if (dup) return { ok: false, error: "A vendor with this email already exists.", fields: { email: "Already registered" } };

    const { data, error } = await db
      .from("vendors")
      .insert({
        company, email, website: website || null, commission_rate: commission,
        contact_name: str(f, "contact_name", 120), phone: str(f, "phone", 40) || null,
        category: str(f, "category", 80) || null, description: str(f, "description", 2000) || null,
        admin_notes: "Added by admin",
      })
      .select("id")
      .single();
    if (error) throw error;

    if (f.get("approve") === "on") {
      const res = await approveVendor(data.id, commission!);
      if (!res.ok) return { ok: true, message: `Vendor added as pending. ${res.error}` };
      return { ok: true, message: `${company} added. ${res.message ?? ""}`.trim() };
    }
    refresh();
    return { ok: true, message: `${company} added as pending.` };
  } catch (e) {
    return fail(e) as FormResult;
  }
}

export async function createProduct(f: FormData): Promise<FormResult> {
  try {
    const db = await adminDb();
    const fields: Record<string, string> = {};
    const title = str(f, "title", 140);
    const url = str(f, "destination_url", 600);
    const priceRaw = str(f, "price", 20);
    const price = priceRaw ? Number(priceRaw) : null;
    const rateRaw = str(f, "commission_rate", 10);
    const commission = rateRaw ? rate(rateRaw) : null;
    const vendorId = str(f, "vendor_id", 60) || null;
    if (title.length < 3) fields.title = "Enter a product name.";
    if (!isUrl(url) && !url.startsWith("/")) fields.destination_url = "Use a full https:// link or a site path like /book";
    if (price !== null && (!Number.isFinite(price) || price < 0)) fields.price = "Enter a valid price.";
    if (rateRaw && commission === null) fields.commission_rate = "0 to 90%";
    if (!str(f, "image_url", 600).startsWith("https://res.cloudinary.com/")) fields.image = "Upload a main image.";
    if (Object.keys(fields).length) return { ok: false, error: "Please fix the highlighted fields.", fields };
    if (vendorId) {
      const { data: v } = await (await adminDb()).from("vendors").select("status").eq("id", vendorId).maybeSingle();
      if (v?.status !== "approved") return { ok: false, error: "That vendor isn't approved yet. Approve them first, or list it as Accunet's own product." };
    }

    const row = {
      vendor_id: vendorId,
      title,
      description: str(f, "description", 2000) || null,
      category: str(f, "category", 80) || null,
      price,
      currency: str(f, "currency", 3) || "USD",
      destination_url: url.startsWith("/") ? `${SITE.url}${url}` : url,
      image_url: str(f, "image_url", 600) || null,
      image_public_id: str(f, "image_public_id", 300) || null,
      gallery: parseGallery(String(f.get("gallery") ?? "")),
      attributes: parseAttributes(String(f.get("attributes") ?? "")),
      commission_rate: vendorId ? commission : null,
      status: f.get("status") === "draft" ? "draft" : "active",
      featured: f.get("featured") === "on",
    };
    let { error } = await db.from("products").insert(row);
    if (error && missingOptionColumns(error)) ({ error } = await db.from("products").insert(withoutOptions(row)));
    if (error) throw error;
    updateTag("products");
    refresh();
    return { ok: true, message: `${title} ${f.get("status") === "draft" ? "saved as draft" : "is live on the Deals page"}.` };
  } catch (e) {
    return fail(e) as FormResult;
  }
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

export async function saveService(f: FormData): Promise<FormResult> {
  try {
    const db = await adminDb();
    const id = str(f, "id", 60);
    const title = str(f, "title", 80);
    const summary = str(f, "summary", 400);
    const ctaUrl = str(f, "cta_url", 300);
    const fields: Record<string, string> = {};
    if (title.length < 3) fields.title = "Enter a service name.";
    if (summary.length < 10) fields.summary = "Write a short description.";
    if (ctaUrl && !isUrl(ctaUrl) && !ctaUrl.startsWith("/")) fields.cta_url = "Use https:// or a path like /book";
    if (Object.keys(fields).length) return { ok: false, error: "Please fix the highlighted fields.", fields };

    const row = {
      title,
      summary,
      points: str(f, "points", 600).split("\n").map((p) => p.trim()).filter(Boolean).slice(0, 6),
      icon: str(f, "icon", 20) || "web",
      price_label: str(f, "price_label", 60) || null,
      cta_label: str(f, "cta_label", 40) || null,
      cta_url: ctaUrl || null,
      sort: Number(str(f, "sort", 6)) || 100,
      active: f.get("active") === "on",
      updated_at: new Date().toISOString(),
    };
    const { error } = id
      ? await db.from("services").update(row).eq("id", id)
      : await db.from("services").insert({ ...row, slug: `${slugify(title)}-${Math.random().toString(36).slice(2, 6)}` });
    if (error) throw error;
    updateTag("services");
    refresh();
    return { ok: true, message: id ? `${title} updated.` : `${title} added to the website.` };
  } catch (e) {
    return fail(e) as FormResult;
  }
}

export async function setServiceActive(id: string, active: boolean): Promise<ActionResult> {
  try {
    const db = await adminDb();
    const { error } = await db.from("services").update({ active, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) throw error;
    updateTag("services");
    refresh();
    return { ok: true, message: active ? "Service is visible on the website" : "Service hidden from the website" };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteService(id: string): Promise<ActionResult> {
  try {
    const db = await adminDb();
    const { error } = await db.from("services").delete().eq("id", id);
    if (error) throw error;
    updateTag("services");
    refresh();
    return { ok: true, message: "Service deleted" };
  } catch (e) {
    return fail(e);
  }
}

/** Deletes images from Cloudinary and clears them from any product that used them. */
export async function deleteMediaAssets(publicIds: string[]): Promise<ActionResult> {
  try {
    const db = await adminDb();
    const ids = publicIds.filter((p) => typeof p === "string" && /^[\w\-/.]+$/.test(p)).slice(0, 100);
    if (!ids.length) return { ok: false, error: "Nothing selected." };
    const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const key = process.env.CLOUDINARY_API_KEY;
    const secret = process.env.CLOUDINARY_API_SECRET;
    if (!cloud || !key || !secret) return { ok: false, error: "Cloudinary keys are missing." };

    const qs = ids.map((id) => `public_ids[]=${encodeURIComponent(id)}`).join("&");
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/resources/image/upload?${qs}&invalidate=true`, {
      method: "DELETE",
      headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}` },
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, error: `Cloudinary refused the delete (${res.status}).` };

    const { data: cleared, error } = await db.from("products").update({ image_url: null, image_public_id: null }).in("image_public_id", ids).select("id");
    if (error) throw error;
    updateTag("products");
    refresh();
    const n = cleared?.length ?? 0;
    return { ok: true, message: `${ids.length} image${ids.length === 1 ? "" : "s"} deleted${n ? `, removed from ${n} product${n === 1 ? "" : "s"}` : ""}.` };
  } catch (e) {
    return fail(e);
  }
}
