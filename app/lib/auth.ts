import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/env";

export type Vendor = {
  id: string;
  company: string;
  contact_name: string;
  email: string;
  phone: string | null;
  website: string | null;
  category: string | null;
  description: string | null;
  commission_rate: number;
  status: "pending" | "approved" | "rejected" | "suspended";
  api_key: string;
};

export type Session = {
  userId: string;
  email: string;
  name: string;
  role: "admin" | "vendor";
  vendor: Vendor | null;
};

/** The signed-in user with their role, or null. Must be called inside a <Suspense> boundary (it reads cookies). */
export const getSession = cache(async (): Promise<Session | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const [{ data: profile }, { data: vendor }] = await Promise.all([
    supabase.from("profiles").select("role, full_name, email").eq("id", claims.sub).maybeSingle(),
    supabase.from("vendors").select("*").eq("user_id", claims.sub).maybeSingle(),
  ]);

  return {
    userId: claims.sub,
    email: String(profile?.email ?? claims.email ?? ""),
    name: profile?.full_name || vendor?.contact_name || String(claims.email ?? "").split("@")[0],
    role: profile?.role === "admin" ? "admin" : "vendor",
    vendor: (vendor as Vendor | null) ?? null,
  };
});

export async function requireAdmin() {
  const s = await getSession();
  if (!s) redirect("/login?next=/admin");
  if (s.role !== "admin") redirect("/vendor");
  return s;
}

export async function requireVendor() {
  const s = await getSession();
  if (!s) redirect("/login?next=/vendor");
  if (s.role === "admin" && !s.vendor) redirect("/admin");
  return s;
}

export const homeFor = (role: Session["role"]) => (role === "admin" ? "/admin" : "/vendor");
