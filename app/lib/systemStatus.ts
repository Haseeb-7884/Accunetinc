import "server-only";
import { createAdminClient, isAdminClientConfigured } from "./supabase/admin";
import { SUPABASE_URL, isSupabaseConfigured } from "./supabase/env";

export type Check = { label: string; ok: boolean; detail: string };

const TABLES = ["profiles", "submissions", "vendors", "products", "services", "clicks", "conversions"] as const;

const mask = (v?: string) => (v ? `${v.slice(0, 7)}…${v.slice(-4)}` : "Not set");

async function timed<T>(fn: () => Promise<T>) {
  const t = performance.now();
  const value = await fn();
  return { value, ms: Math.round(performance.now() - t) };
}

export async function supabaseStatus() {
  const env: Check[] = [
    { label: "Project URL", ok: !!SUPABASE_URL, detail: SUPABASE_URL ? new URL(SUPABASE_URL).host : "Not set" },
    { label: "Publishable key", ok: isSupabaseConfigured(), detail: mask(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) },
    { label: "Secret key", ok: isAdminClientConfigured(), detail: isAdminClientConfigured() ? "Set (hidden)" : "Not set" },
  ];
  if (!isAdminClientConfigured()) return { connected: false, latency: 0, env, tables: [], users: null as null | { total: number; admins: number; vendors: number }, error: "Add the Supabase keys to .env.local" };

  const db = createAdminClient();
  try {
    const { value: tables, ms } = await timed(() =>
      Promise.all(
        TABLES.map(async (t) => {
          const { count, error } = await db.from(t).select("*", { count: "exact", head: true });
          return { name: t, ok: !error, count: count ?? 0, error: error?.message };
        }),
      ),
    );
    const [list, roles] = await Promise.all([db.auth.admin.listUsers({ page: 1, perPage: 1 }), db.from("profiles").select("role")]);
    const r = roles.data ?? [];
    return {
      connected: tables.some((t) => t.ok),
      latency: ms,
      env,
      tables,
      users: { total: (list.data as { total?: number })?.total ?? r.length, admins: r.filter((x) => x.role === "admin").length, vendors: r.filter((x) => x.role === "vendor").length },
      error: tables.find((t) => !t.ok)?.error,
    };
  } catch (e) {
    return { connected: false, latency: 0, env, tables: [], users: null, error: e instanceof Error ? e.message : "Couldn't reach Supabase" };
  }
}

export type CloudAsset = { id: string; url: string; bytes: number; format: string; created: string; width?: number; height?: number };

export async function cloudinaryStatus() {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  const folder = process.env.CLOUDINARY_UPLOAD_FOLDER || "accunet/products";
  const env: Check[] = [
    { label: "Cloud name", ok: !!cloud, detail: cloud || "Not set" },
    { label: "API key", ok: !!key, detail: mask(key) },
    { label: "API secret", ok: !!secret, detail: secret ? "Set (hidden)" : "Not set" },
    { label: "Upload folder", ok: true, detail: folder },
  ];
  if (!cloud || !key || !secret) return { connected: false, latency: 0, env, usage: null, assets: [] as CloudAsset[], folder, error: "Add the Cloudinary keys to .env.local" };

  const headers = { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}` };
  try {
    const { value: res, ms } = await timed(() => fetch(`https://api.cloudinary.com/v1_1/${cloud}/usage`, { headers, cache: "no-store" }));
    if (!res.ok) return { connected: false, latency: ms, env, usage: null, assets: [], folder, error: res.status === 401 ? "Cloudinary rejected the API key or secret" : `Cloudinary returned ${res.status}` };
    const u = await res.json();
    const list = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/resources/image/upload?prefix=${encodeURIComponent(folder)}&max_results=100`, { headers, cache: "no-store" }).then((r) => (r.ok ? r.json() : { resources: [] }));
    return {
      connected: true,
      latency: ms,
      env,
      folder,
      error: undefined,
      usage: {
        plan: String(u.plan ?? "—"),
        updated: String(u.last_updated ?? ""),
        credits: { used: Number(u.credits?.usage ?? 0), limit: Number(u.credits?.limit ?? 0), percent: Number(u.credits?.used_percent ?? 0) },
        storage: Number(u.storage?.usage ?? 0),
        bandwidth: Number(u.bandwidth?.usage ?? 0),
        transformations: Number(u.transformations?.usage ?? 0),
        resources: Number(u.resources ?? 0),
        requests: Number(u.requests ?? 0),
      },
      assets: ((list.resources ?? []) as { public_id: string; secure_url: string; bytes: number; format: string; created_at: string; width: number; height: number }[]).map((a) => ({ id: a.public_id, url: a.secure_url, bytes: a.bytes, format: a.format, created: a.created_at, width: a.width, height: a.height })).sort((a, b) => b.created.localeCompare(a.created)),
    };
  } catch (e) {
    return { connected: false, latency: 0, env, usage: null, assets: [], folder, error: e instanceof Error ? e.message : "Couldn't reach Cloudinary" };
  }
}
