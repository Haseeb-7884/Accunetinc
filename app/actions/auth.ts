"use server";

import { redirect } from "next/navigation";
import { isRateLimited } from "../lib/rateLimit";
import { createClient } from "../lib/supabase/server";
import { isSupabaseConfigured } from "../lib/supabase/env";
import { SITE } from "../lib/site";

export type AuthResult = { error?: string; message?: string };

const safeNext = (next: string) => (next.startsWith("/admin") || next.startsWith("/vendor") || next.startsWith("/account") ? next : "");

export async function signIn(_: AuthResult, f: FormData): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return { error: "Login isn't connected yet. Add the Supabase keys to .env.local." };
  const email = String(f.get("email") ?? "").trim();
  const password = String(f.get("password") ?? "");
  if (!email || !password) return { error: "Please enter your email and password." };
  if (await isRateLimited("signin", 10, 15 * 60_000)) return { error: "Too many sign-in attempts. Please wait 15 minutes and try again." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "That email and password don't match. Please try again." };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  const next = safeNext(String(f.get("next") ?? ""));
  redirect(next || (profile?.role === "admin" ? "/admin" : "/vendor"));
}

export async function sendReset(_: AuthResult, f: FormData): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return { error: "Login isn't connected yet." };
  const email = String(f.get("email") ?? "").trim();
  if (!email) return { error: "Enter your email above first." };
  if (await isRateLimited("reset", 3, 15 * 60_000)) return { error: "Too many reset requests. Please wait a few minutes." };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${SITE.url}/auth/confirm?next=/account/password` });
  return { message: "If that email has an account, a reset link is on its way." };
}

export async function updatePassword(_: AuthResult, f: FormData): Promise<AuthResult> {
  const password = String(f.get("password") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (password !== String(f.get("confirm") ?? "")) return { error: "The two passwords don't match." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Your link may have expired. Request a new one from the login page." };
  const { data } = await supabase.auth.getClaims();
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data?.claims?.sub ?? "").maybeSingle();
  redirect(profile?.role === "admin" ? "/admin" : "/vendor");
}

export async function signOut() {
  if (isSupabaseConfigured()) await (await createClient()).auth.signOut();
  redirect("/login?signed_out=1");
}

/** Change password from inside the dashboard: checks the current password first. */
export async function changePassword(_: AuthResult, f: FormData): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return { error: "Login isn't connected yet." };
  const current = String(f.get("current") ?? "");
  const password = String(f.get("password") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters for the new password." };
  if (password !== String(f.get("confirm") ?? "")) return { error: "The new passwords don't match." };
  if (password === current) return { error: "Choose a password different from the current one." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = String(data?.claims?.email ?? "");
  if (!email) return { error: "Please sign in again." };
  if (await isRateLimited("pw-change", 5, 15 * 60_000)) return { error: "Too many attempts. Please wait 15 minutes." };
  const { error: wrong } = await supabase.auth.signInWithPassword({ email, password: current });
  if (wrong) return { error: "Your current password isn't right." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  return { message: "Password changed." };
}
