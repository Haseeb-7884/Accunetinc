import "server-only";
import { headers } from "next/headers";

// Simple per-visitor limiter kept in server memory. It stops form floods and password guessing
// from one address. (Each server instance keeps its own counts, which is enough for this site.)
const hits = new Map<string, number[]>();

export async function visitorIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
}

/** True when this visitor has done `action` `max` times in the last `windowMs`. */
export async function isRateLimited(action: string, max: number, windowMs: number) {
  const key = `${action}:${await visitorIp()}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return false;
}
