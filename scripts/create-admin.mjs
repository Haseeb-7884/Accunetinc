// Creates (or upgrades) an admin login in Supabase.
// Run from the project folder:  npm run create-admin
// It asks for the email and password, so nothing secret is stored in the code.

import readline from "node:readline";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local");
  process.exit(1);
}

function ask(question, hidden = false) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (hidden) rl._writeToOutput = (s) => rl.output.write(s.startsWith(question) ? s : "*".repeat(s.length ? 1 : 0));
  return new Promise((resolve) => rl.question(question, (a) => { rl.close(); if (hidden) process.stdout.write("\n"); resolve(a.trim()); }));
}

const email = (await ask("Admin email: ")).toLowerCase();
const password = await ask("Admin password (min 8 characters): ", true);
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
  console.error("Please enter a valid email and a password of at least 8 characters.");
  process.exit(1);
}

const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

// Find an existing user with this email, or create one (already confirmed).
let userId;
for (let page = 1; !userId; page++) {
  const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
  if (error) throw error;
  userId = data.users.find((u) => u.email?.toLowerCase() === email)?.id;
  if (data.users.length < 200) break;
}

if (userId) {
  const { error } = await db.auth.admin.updateUserById(userId, { password, email_confirm: true });
  if (error) throw error;
  console.log("Existing user found: password updated.");
} else {
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Admin" } });
  if (error) throw error;
  userId = data.user.id;
  console.log("User created.");
}

const { error: roleError } = await db.from("profiles").upsert({ id: userId, email, full_name: "Admin", role: "admin" }, { onConflict: "id" });
if (roleError) {
  console.error("Couldn't set the admin role:", roleError.message);
  console.error("Run supabase/schema.sql again in the Supabase SQL editor, then re-run this script.");
  process.exit(1);
}
console.log(`Done. ${email} is an admin. Sign in at /login.`);
