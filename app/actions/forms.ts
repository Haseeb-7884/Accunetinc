"use server";

import { createAdminClient, isAdminClientConfigured } from "../lib/supabase/admin";
import { getPlan } from "../components/remoteSupportConfig";
import { isRateLimited } from "../lib/rateLimit";
import { getServices } from "../lib/services";
import { guideFor } from "../lib/serviceGuides";

export type FormResult =
  | { ok: true; ref: string }
  | { ok: false; error: string; fields?: Record<string, string> }
  | { ok: false; offline: true }; // database not set up yet: the form falls back to email

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PRIORITIES = ["Low", "Normal", "High", "Urgent"];

const text = (f: FormData, key: string, max = 500) => String(f.get(key) ?? "").trim().slice(0, max);

function makeRef(prefix: string) {
  const d = new Date();
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(3)), (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 5).toUpperCase();
  return `${prefix}-${ymd}-${rand}`;
}

function checkContact(f: FormData) {
  const fields: Record<string, string> = {};
  if (!text(f, "name")) fields.name = "Please enter your name.";
  if (!EMAIL_RE.test(text(f, "email"))) fields.email = "Please enter a valid email address.";
  return fields;
}

async function save(row: Record<string, unknown>, prefix: string): Promise<FormResult> {
  if (!isAdminClientConfigured()) return { ok: false, offline: true };
  if (await isRateLimited("form", 6, 10 * 60_000)) return { ok: false, error: "You've sent several requests in a short time. Please wait a few minutes and try again." };
  const ref = makeRef(prefix);
  // Every request starts its history with "Received", shown on the tracking page.
  const meta = { ...((row.meta as Record<string, unknown>) ?? {}), timeline: [{ status: "new", at: new Date().toISOString(), by: "system" }] };
  const { error } = await createAdminClient().from("submissions").insert({ ...row, meta, ref });
  if (error) {
    console.error("submission insert failed", error.message);
    return { ok: false, error: "We couldn't save your request just now. Please try again, or email us." };
  }
  return { ok: true, ref };
}

/** Contact form on the home page. */
export async function submitContact(f: FormData): Promise<FormResult> {
  if (text(f, "website_hp")) return { ok: true, ref: "OK" }; // spam bot filled the hidden field
  const fields = checkContact(f);
  if (!text(f, "message", 5000)) fields.message = "Please tell us a little about your project.";
  if (Object.keys(fields).length) return { ok: false, error: "Please check the highlighted fields.", fields };

  return save(
    {
      type: "contact",
      name: text(f, "name", 120),
      email: text(f, "email", 200),
      category: text(f, "service", 80) || null,
      subject: `Website enquiry${text(f, "service") ? `: ${text(f, "service")}` : ""}`,
      message: text(f, "message", 5000),
    },
    "MSG",
  );
}

/**
 * Service onboarding (the form on each service page). Only fields the service's guide
 * defines are stored, and select/chip answers must be one of the listed options.
 */
export async function submitOnboarding(f: FormData): Promise<FormResult> {
  if (text(f, "website_hp")) return { ok: true, ref: "OK" };
  const service = (await getServices()).find((s) => s.slug === text(f, "service", 120));
  if (!service) return { ok: false, error: "This service is no longer available. Please use the contact form." };
  const guide = guideFor(service.slug, service.title);

  const fields = checkContact(f);
  const answers: Record<string, string> = {};
  for (const field of guide.fields) {
    if (field.type === "chips") {
      const picked = f.getAll(field.name).map(String).filter((v) => field.options.includes(v));
      if (picked.length) answers[field.label] = picked.join(", ");
    } else if (field.type === "select") {
      const v = text(f, field.name, 120);
      if (v && field.options.includes(v)) answers[field.label] = v;
      else if (field.required) fields[field.name] = "Please choose an option.";
    } else {
      const v = text(f, field.name, 300);
      if (v) answers[field.label] = v;
      else if (field.required) fields[field.name] = "Please fill this in.";
    }
  }
  if (Object.keys(fields).length) return { ok: false, error: "Please check the highlighted fields.", fields };

  const details = text(f, "details", 4000);
  const diagnosis = text(f, "diagnosis", 4000);
  const message = [
    ...Object.entries(answers).map(([k, v]) => `${k}: ${v}`),
    details && `\nDetails:\n${details}`,
    diagnosis && `\nIssue check (from the service assistant):\n${diagnosis}`,
  ]
    .filter(Boolean)
    .join("\n");

  return save(
    {
      type: "contact",
      name: text(f, "name", 120),
      email: text(f, "email", 200),
      company: text(f, "company", 120) || null,
      phone: text(f, "phone", 40) || null,
      category: service.title,
      subject: `Onboarding: ${service.title}`,
      message: message || "(no details)",
      meta: { onboarding: { service: service.slug, answers, ...(diagnosis ? { diagnosis } : {}) } },
    },
    "ONB",
  );
}

/** Help desk ticket. */
export async function submitTicket(f: FormData): Promise<FormResult> {
  if (text(f, "website_hp")) return { ok: true, ref: "OK" };
  const fields = checkContact(f);
  if (!text(f, "subject")) fields.subject = "Please add a short summary.";
  if (text(f, "description", 5000).length < 10) fields.description = "Please describe the problem in a few words.";
  if (Object.keys(fields).length) return { ok: false, error: "Please check the highlighted fields.", fields };

  const priority = PRIORITIES.includes(text(f, "priority")) ? text(f, "priority") : "Normal";
  const system = text(f, "system_info", 3000);
  return save(
    {
      type: "ticket",
      name: text(f, "name", 120),
      email: text(f, "email", 200),
      company: text(f, "company", 120) || null,
      subject: text(f, "subject", 160),
      category: text(f, "category", 80),
      priority,
      message: text(f, "description", 5000),
      meta: system ? { system } : {},
    },
    "ACC",
  );
}

/** Remote support booking (the "order" for a support plan). */
export async function submitBooking(f: FormData): Promise<FormResult> {
  if (text(f, "website_hp")) return { ok: true, ref: "OK" };
  const fields = checkContact(f);
  const plan = getPlan(text(f, "plan"));
  if (!plan) fields.plan = "Please choose a plan.";
  if (text(f, "issue", 3000).length < 5) fields.issue = "Please tell us briefly what needs fixing.";
  const date = text(f, "preferred_date", 10);
  const hour = Number(text(f, "preferred_hour", 2));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !text(f, "preferred_hour") || !(hour >= 0 && hour <= 23)) fields.preferred_time = "Please pick a date and time.";
  if (Object.keys(fields).length || !plan) return { ok: false, error: "Please check the highlighted fields.", fields };

  // A service is booked once, so there is no quantity.
  return save(
    {
      type: "booking",
      name: text(f, "name", 120),
      email: text(f, "email", 200),
      phone: text(f, "phone", 40) || null,
      subject: plan.name,
      category: "Remote support",
      plan_id: plan.id,
      amount: plan.amount,
      message: text(f, "issue", 3000),
      meta: {
        preferred_time: text(f, "preferred_time", 120),
        preferred_date: date,
        preferred_hour: hour,
        timezone: text(f, "timezone", 60),
        payment: "PayPal (pending)",
      },
    },
    "BKG",
  );
}

/** Vendor / partner application. Creates a pending vendor for the admin to review. */
export async function applyVendor(f: FormData): Promise<FormResult> {
  if (text(f, "website_hp")) return { ok: true, ref: "OK" };
  const fields: Record<string, string> = {};
  if (!text(f, "company")) fields.company = "Please enter your company name.";
  if (!text(f, "contact_name")) fields.contact_name = "Please enter your name.";
  if (!EMAIL_RE.test(text(f, "email"))) fields.email = "Please enter a valid email address.";
  const website = text(f, "website", 300);
  if (!/^https?:\/\/\S+\.\S+/.test(website)) fields.website = "Please enter your website, starting with https://";
  if (!f.get("agree")) fields.agree = "Please accept the partner terms.";
  if (Object.keys(fields).length) return { ok: false, error: "Please check the highlighted fields.", fields };

  if (!isAdminClientConfigured()) return { ok: false, offline: true };
  const db = createAdminClient();
  const email = text(f, "email", 200).toLowerCase();
  const { data: existing } = await db.from("vendors").select("id, status").eq("email", email).maybeSingle();
  if (existing) return { ok: false, error: `We already have an application for ${email} (status: ${existing.status}).` };

  const { data, error } = await db
    .from("vendors")
    .insert({
      company: text(f, "company", 160),
      contact_name: text(f, "contact_name", 120),
      email,
      phone: text(f, "phone", 40) || null,
      website,
      category: text(f, "category", 80) || null,
      description: text(f, "description", 2000) || null,
    })
    .select("id")
    .single();
  if (error) {
    console.error("vendor insert failed", error.message);
    return { ok: false, error: "We couldn't save your application just now. Please try again." };
  }
  return { ok: true, ref: `VND-${String(data.id).slice(0, 8).toUpperCase()}` };
}
