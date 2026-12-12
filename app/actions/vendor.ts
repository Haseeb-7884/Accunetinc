"use server";

import { missingOptionColumns, parseAttributes, parseGallery, withoutOptions } from "../lib/productOptions";

import { createHash } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import { getSession } from "../lib/auth";
import { createClient } from "../lib/supabase/server";

export type VendorResult = { ok: true; message?: string } | { ok: false; error: string; fields?: Record<string, string> };

/** Approved vendor (or admin) only. */
async function approvedVendor() {
  const s = await getSession();
  if (!s?.vendor || s.vendor.status !== "approved") throw new Error("Not allowed");
  return { session: s, vendor: s.vendor, db: await createClient() };
}

const fail = (e: unknown): VendorResult => ({
  ok: false,
  error: e instanceof Error && e.message === "Not allowed" ? "Your vendor account isn't approved yet." : "Something went wrong. Please try again.",
});
const text = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);

// ───────────── Cloudinary signed upload ─────────────
export async function signUpload(): Promise<{ ok: true; cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string } | { ok: false; error: string }> {
  const s = await getSession();
  if (!s || (s.role !== "admin" && s.vendor?.status !== "approved")) return { ok: false, error: "Not allowed" };
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
  const apiKey = process.env.CLOUDINARY_API_KEY ?? "";
  const secret = process.env.CLOUDINARY_API_SECRET ?? "";
  if (!cloudName || !apiKey || !secret) return { ok: false, error: "Image uploads aren't connected yet (Cloudinary keys missing)." };

  const folder = `${process.env.CLOUDINARY_UPLOAD_FOLDER || "accunet/products"}/${s.vendor?.id ?? "admin"}`;
  const timestamp = Math.round(Date.now() / 1000);
  // Cloudinary signature: sorted params joined with & plus the API secret, SHA-1.
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest("hex");
  return { ok: true, cloudName, apiKey, timestamp, folder, signature };
}

// ───────────── Products ─────────────
export async function saveProduct(f: FormData): Promise<VendorResult> {
  try {
    const { vendor, db } = await approvedVendor();
    const fields: Record<string, string> = {};
    const title = text(f, "title", 140);
    const url = text(f, "destination_url", 600);
    const priceRaw = text(f, "price");
    const price = priceRaw ? Number(priceRaw) : null;
    if (title.length < 3) fields.title = "Please enter a product name.";
    if (!/^https?:\/\/\S+\.\S+/.test(url)) fields.destination_url = "Enter the full product page link, starting with https://";
    if (price !== null && (!Number.isFinite(price) || price < 0)) fields.price = "Enter a valid price.";
    const imageUrl = text(f, "image_url", 600);
    if (!imageUrl.startsWith("https://res.cloudinary.com/")) fields.image = "Upload a main image.";
    if (Object.keys(fields).length) return { ok: false, error: "Please check the highlighted fields.", fields };

    const row = {
      title,
      description: text(f, "description", 2000) || null,
      category: text(f, "category", 80) || null,
      price,
      currency: (text(f, "currency", 3) || "USD").toUpperCase(),
      destination_url: url,
      image_url: imageUrl.startsWith("https://res.cloudinary.com/") ? imageUrl : null,
      image_public_id: text(f, "image_public_id", 300) || null,
      gallery: parseGallery(String(f.get("gallery") ?? "")),
      attributes: parseAttributes(String(f.get("attributes") ?? "")),
      status: f.get("draft") ? "draft" : "pending", // every change goes back to review
    };
    const id = text(f, "id", 60);
    const write = (r: Partial<typeof row>) =>
      id ? db.from("products").update(r).eq("id", id).eq("vendor_id", vendor.id) : db.from("products").insert({ ...r, vendor_id: vendor.id });
    let { error } = await write(row);
    if (error && missingOptionColumns(error)) ({ error } = await write(withoutOptions(row)));
    if (error) throw error;
    updateTag("products");
    refresh();
    return { ok: true, message: row.status === "draft" ? "Saved as draft." : "Sent for review. It goes live once approved." };
  } catch (e) {
    return fail(e);
  }
}

export async function archiveProduct(id: string): Promise<VendorResult> {
  try {
    const { vendor, db } = await approvedVendor();
    const { error } = await db.from("products").update({ status: "archived" }).eq("id", id).eq("vendor_id", vendor.id);
    if (error) throw error;
    updateTag("products");
    refresh();
    return { ok: true, message: "Product hidden from the Deals page." };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Sales ─────────────
/** Vendor reports a sale that came from an Accunet link. */
export async function reportSale(f: FormData): Promise<VendorResult> {
  try {
    const { vendor, db } = await approvedVendor();
    const amount = Number(text(f, "amount"));
    const orderRef = text(f, "order_ref", 120);
    const productId = text(f, "product_id", 60) || null;
    const clickId = text(f, "click_id", 60) || null;
    const fields: Record<string, string> = {};
    if (!orderRef) fields.order_ref = "Enter your order number.";
    if (!Number.isFinite(amount) || amount <= 0) fields.amount = "Enter the sale amount.";
    if (clickId && !/^[0-9a-f-]{36}$/i.test(clickId)) fields.click_id = "That click ID doesn't look right.";
    if (Object.keys(fields).length) return { ok: false, error: "Please check the highlighted fields.", fields };

    let rate = Number(vendor.commission_rate);
    if (productId) {
      const { data: p } = await db.from("products").select("commission_rate").eq("id", productId).eq("vendor_id", vendor.id).maybeSingle();
      if (p?.commission_rate !== null && p?.commission_rate !== undefined) rate = Number(p.commission_rate);
    }
    // Vendors can only read their own data, so inserting goes through a security-definer function.
    const { error } = await db.rpc("vendor_report_sale", {
      p_product_id: productId,
      p_click_id: clickId,
      p_order_ref: orderRef,
      p_amount: amount,
    });
    if (error) {
      if (error.code === "23505") return { ok: false, error: "That order number was already reported." };
      throw error;
    }
    refresh();
    return { ok: true, message: `Sale reported. Commission ${rate}% is pending review.` };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Profile ─────────────
export async function updateVendorProfile(f: FormData): Promise<VendorResult> {
  try {
    const s = await getSession();
    if (!s?.vendor) throw new Error("Not allowed");
    const db = await createClient();
    const website = text(f, "website", 300);
    if (website && !/^https?:\/\/\S+\.\S+/.test(website)) return { ok: false, error: "Website must start with https://", fields: { website: "Website must start with https://" } };
    const { error } = await db
      .from("vendors")
      .update({
        company: text(f, "company", 160) || s.vendor.company,
        contact_name: text(f, "contact_name", 120) || s.vendor.contact_name,
        phone: text(f, "phone", 40) || null,
        website: website || null,
        category: text(f, "category", 80) || null,
        description: text(f, "description", 2000) || null,
      })
      .eq("id", s.vendor.id);
    if (error) throw error;
    refresh();
    return { ok: true, message: "Profile saved." };
  } catch (e) {
    return fail(e);
  }
}
