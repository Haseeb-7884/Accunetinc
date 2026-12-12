import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

const SECRET = process.env.SUPABASE_SECRET_KEY ?? "";

export const isAdminClientConfigured = () => Boolean(SUPABASE_URL && SECRET);

/**
 * Server-only client with full access (bypasses row level security).
 * Used for public form inserts, click tracking and vendor invites. Never import in client code.
 */
export function createAdminClient() {
  return createClient(SUPABASE_URL, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
}
