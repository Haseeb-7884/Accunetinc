import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, isSupabaseConfigured } from "./supabase/env";

export type Service = {
  id: string; slug: string; title: string; summary: string; points: string[]; icon: string;
  price_label: string | null; cta_label: string | null; cta_url: string | null; sort: number; active: boolean;
};

/** Used until the services table exists, and if the database can't be reached. */
export const DEFAULT_SERVICES: Service[] = [
  { id: "d1", slug: "website-development", title: "Website Development", summary: "Brand-new builds and redesigns that look professional, load quickly and offer the latest functionality to your users.", points: ["Custom design & UX", "PHP, WordPress & Java", "Search engine optimization"], icon: "web", price_label: null, cta_label: null, cta_url: null, sort: 10, active: true },
  { id: "d2", slug: "google-workspace", title: "Google Workspace", summary: "Gmail, Docs, Drive and Calendar for business (formerly G Suite), with migration and support services included.", points: ["Professional email", "Data migration", "Admin & user support"], icon: "mail", price_label: null, cta_label: null, cta_url: null, sort: 20, active: true },
  { id: "d3", slug: "cloud-computing", title: "Cloud Computing", summary: "Custom solutions and ongoing support for your environments on AWS, Google Cloud and Microsoft Azure.", points: ["AWS · Google Cloud · Azure", "Cloud migration", "DevOps & monitoring"], icon: "cloud", price_label: null, cta_label: null, cta_url: null, sort: 30, active: true },
  { id: "d4", slug: "voip-telephony", title: "VoIP Telephony", summary: "Modern business phone systems that work from any desk or device, and reduce your phone bill by 50% or more.", points: ["Save 50% or more", "Smart call routing", "Desk, mobile & remote"], icon: "phone", price_label: null, cta_label: null, cta_url: null, sort: 40, active: true },
];

/** Active services for the public site, cached until an admin edits them. */
export async function getServices(): Promise<Service[]> {
  "use cache";
  cacheTag("services");
  cacheLife("days");
  if (!isSupabaseConfigured()) return DEFAULT_SERVICES;
  const db = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const { data, error } = await db.from("services").select("*").eq("active", true).order("sort").order("created_at");
  if (error || !data?.length) return DEFAULT_SERVICES;
  return data as Service[];
}
