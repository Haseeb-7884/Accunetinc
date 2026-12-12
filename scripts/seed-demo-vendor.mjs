// Adds a complete DEMO vendor so you can see every part of the portal working:
// an approved "Dell (Demo)" vendor with products, images, colour/size options, clicks and sales,
// plus one vendor still waiting for approval.
//
// Run from the project folder:  npm run seed-demo
// Safe to run again: it updates the demo records instead of duplicating them.
// It asks for an optional vendor login (email + password) so you can sign in as the vendor.
// Remove everything later with:  npm run seed-demo -- --remove

import readline from "node:readline";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const env = process.env;
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const secret = env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local");
  process.exit(1);
}
const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

const DEMO_EMAIL = "dell-demo@example.com"; // contact email on the vendor record (not a login)
const PENDING_EMAIL = "northwind-demo@example.com";
const DAY = 86_400_000;

// ───────────── Remove mode ─────────────
if (process.argv.includes("--remove")) {
  const { data: vs } = await db.from("vendors").select("id, user_id").in("email", [DEMO_EMAIL, PENDING_EMAIL]);
  for (const v of vs ?? []) {
    await db.from("products").delete().eq("vendor_id", v.id); // clicks and sales go with them
    await db.from("vendors").delete().eq("id", v.id);
  }
  console.log(`Removed ${vs?.length ?? 0} demo vendors and their products, clicks and sales.`);
  process.exit(0);
}

// ───────────── Images (simple illustrations uploaded to Cloudinary) ─────────────
const cloud = env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const ckey = env.CLOUDINARY_API_KEY;
const csecret = env.CLOUDINARY_API_SECRET;
const folder = `${env.CLOUDINARY_UPLOAD_FOLDER || "accunet/products"}/demo-dell`;

function art(kind, bg, accent) {
  const shapes = {
    laptop: `<rect x="190" y="130" width="420" height="260" rx="16" fill="#1e293b"/><rect x="205" y="145" width="390" height="230" rx="6" fill="${accent}"/><path d="M140 400h520l-40 40H180z" fill="#334155"/>`,
    monitor: `<rect x="150" y="110" width="500" height="300" rx="14" fill="#1e293b"/><rect x="165" y="125" width="470" height="270" rx="4" fill="${accent}"/><rect x="380" y="410" width="40" height="50" fill="#334155"/><rect x="300" y="455" width="200" height="16" rx="8" fill="#334155"/>`,
    keyboard: `<rect x="130" y="230" width="420" height="150" rx="18" fill="#1e293b"/>${Array.from({ length: 24 }, (_, i) => `<rect x="${150 + (i % 8) * 49}" y="${250 + Math.floor(i / 8) * 40}" width="40" height="30" rx="5" fill="${accent}"/>`).join("")}<rect x="580" y="250" width="90" height="140" rx="45" fill="#1e293b"/><line x1="625" y1="260" x2="625" y2="310" stroke="${accent}" stroke-width="4"/>`,
    dock: `<rect x="230" y="220" width="340" height="140" rx="22" fill="#1e293b"/>${[0, 1, 2, 3].map((i) => `<rect x="${265 + i * 72}" y="270" width="48" height="22" rx="6" fill="${accent}"/>`).join("")}<circle cx="520" cy="250" r="8" fill="#22c55e"/>`,
    tower: `<rect x="300" y="100" width="200" height="380" rx="16" fill="#1e293b"/><rect x="325" y="130" width="150" height="10" rx="5" fill="${accent}"/><rect x="325" y="155" width="150" height="10" rx="5" fill="${accent}"/><circle cx="400" cy="420" r="18" fill="${accent}"/>`,
    headset: `<path d="M260 330a140 140 0 0 1 280 0" fill="none" stroke="#1e293b" stroke-width="26"/><rect x="225" y="310" width="70" height="120" rx="30" fill="#1e293b"/><rect x="505" y="310" width="70" height="120" rx="30" fill="#1e293b"/><rect x="240" y="330" width="40" height="80" rx="18" fill="${accent}"/><rect x="520" y="330" width="40" height="80" rx="18" fill="${accent}"/>`,
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="${bg}"/>${shapes[kind]}<text x="400" y="560" text-anchor="middle" font-family="Arial" font-size="22" fill="#64748b">DEMO PRODUCT IMAGE</text></svg>`;
}

async function upload(name, svg) {
  if (!cloud || !ckey || !csecret) return null;
  const public_id = name;
  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = `folder=${folder}&overwrite=true&public_id=${public_id}&timestamp=${timestamp}`;
  const signature = createHash("sha1").update(toSign + csecret).digest("hex");
  const body = new FormData();
  body.append("file", `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`);
  for (const [k, v] of Object.entries({ api_key: ckey, timestamp, folder, public_id, overwrite: "true", signature })) body.append(k, String(v));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body });
  const json = await res.json();
  if (!res.ok) {
    console.warn(`  image ${name} not uploaded: ${json.error?.message ?? res.status}`);
    return null;
  }
  // Ask Cloudinary for a PNG copy, so every browser shows it.
  return { url: json.secure_url.replace(/\.svg$/, ".png"), publicId: json.public_id };
}

// ───────────── Vendors ─────────────
async function upsertVendor(row) {
  const { data: found } = await db.from("vendors").select("id").eq("email", row.email).maybeSingle();
  const { data, error } = found
    ? await db.from("vendors").update(row).eq("id", found.id).select("id, api_key").single()
    : await db.from("vendors").insert(row).select("id, api_key").single();
  if (error) throw error;
  return data;
}

console.log("Creating demo vendors…");
const dell = await upsertVendor({
  company: "Dell (Demo)",
  contact_name: "Demo Partner Manager",
  email: DEMO_EMAIL,
  phone: "+1 (800) 555-0142",
  website: "https://www.dell.com",
  category: "Hardware & devices",
  description: "DEMO vendor for testing the Accunet partner portal: business laptops, monitors, docks and accessories.",
  commission_rate: 12,
  status: "approved",
  admin_notes: "Demo data. Remove with: npm run seed-demo -- --remove",
});
await upsertVendor({
  company: "Northwind Tech Supplies (Demo)",
  contact_name: "Demo Applicant",
  email: PENDING_EMAIL,
  phone: "+1 (510) 555-0199",
  website: "https://example.com",
  category: "Networking",
  description: "DEMO application waiting for admin approval. Approve or reject it from Admin > Vendors.",
  commission_rate: 10,
  status: "pending",
});

// ───────────── Products ─────────────
const PRODUCTS = [
  { code: "demodell01", kind: "laptop", bg: "#eff6ff", accent: "#60a5fa", title: "14-inch Business Laptop (Demo)", price: 1049, category: "Hardware & devices", featured: true, rate: 15,
    description: "Lightweight 14\" laptop for remote teams: Intel Core Ultra 7, 16 GB RAM, 512 GB SSD, all-day battery.",
    attributes: [{ name: "Color", type: "color", values: ["#1f2937", "#9ca3af"] }, { name: "Memory", type: "text", values: ["16 GB", "32 GB"] }, { name: "Storage", type: "text", values: ["512 GB SSD", "1 TB SSD"] }] },
  { code: "demodell02", kind: "monitor", bg: "#f0fdf4", accent: "#4ade80", title: "27-inch 4K USB-C Monitor (Demo)", price: 429, category: "Hardware & devices", featured: true,
    description: "27\" 4K IPS display with one-cable USB-C charging (90 W) and a built-in KVM switch.",
    attributes: [{ name: "Size", type: "text", values: ["24 inch", "27 inch", "32 inch"] }] },
  { code: "demodell03", kind: "keyboard", bg: "#fdf4ff", accent: "#c084fc", title: "Wireless Keyboard & Mouse Combo (Demo)", price: 79, category: "Hardware & devices",
    description: "Quiet keys, multi-device pairing and up to 36 months of battery life.",
    attributes: [{ name: "Color", type: "color", values: ["#111827", "#f8fafc", "#1d4ed8"] }, { name: "Layout", type: "text", values: ["US English", "UK English"] }] },
  { code: "demodell04", kind: "dock", bg: "#fff7ed", accent: "#fb923c", title: "USB-C Docking Station (Demo)", price: 239, category: "Hardware & devices",
    description: "Connect two 4K screens, Ethernet and USB with one cable. Works with most USB-C laptops.",
    attributes: [{ name: "Power", type: "text", values: ["130 W", "180 W"] }] },
  { code: "demodell05", kind: "tower", bg: "#f1f5f9", accent: "#38bdf8", title: "Compact Tower Workstation (Demo)", price: 1599, category: "Hardware & devices",
    description: "Small-form workstation for design and engineering: Core i9, 32 GB RAM, pro graphics.",
    attributes: [{ name: "Variant", type: "text", values: ["Standard", "Pro graphics"] }] },
  // Left "pending" on purpose so you can test product approval.
  { code: "demodell06", kind: "headset", bg: "#fefce8", accent: "#facc15", title: "Noise-cancelling Headset (Demo)", price: 149, category: "Hardware & devices", status: "pending",
    description: "Teams and Zoom certified headset with a boom mic. Waiting for admin approval.",
    attributes: [{ name: "Color", type: "color", values: ["#0f172a", "#e2e8f0"] }] },
];

const probe = await db.from("products").select("gallery").limit(1);
const hasOptions = !probe.error;
if (!hasOptions) console.log("  Note: run supabase/update-product-options.sql, then run this again to add extra images and options.");

console.log(cloud ? "Uploading demo images to Cloudinary…" : "Cloudinary keys missing: products get no images.");
const productIds = [];
for (const p of PRODUCTS) {
  const main = await upload(`${p.code}-main`, art(p.kind, p.bg, p.accent));
  const extra1 = await upload(`${p.code}-2`, art(p.kind, "#ffffff", p.accent));
  const extra2 = await upload(`${p.code}-3`, art(p.kind, "#e2e8f0", p.accent));
  const row = {
    vendor_id: dell.id,
    code: p.code,
    title: p.title,
    description: p.description,
    category: p.category,
    price: p.price,
    currency: "USD",
    destination_url: "https://www.dell.com/en-us",
    image_url: main?.url ?? null,
    image_public_id: main?.publicId ?? null,
    commission_rate: p.rate ?? null,
    status: p.status ?? "active",
    featured: Boolean(p.featured),
    ...(hasOptions ? { gallery: [extra1, extra2].filter(Boolean), attributes: p.attributes } : {}),
  };
  const { data: found } = await db.from("products").select("id").eq("code", p.code).maybeSingle();
  const { data, error } = found
    ? await db.from("products").update(row).eq("id", found.id).select("id").single()
    : await db.from("products").insert(row).select("id").single();
  if (error) throw error;
  productIds.push({ id: data.id, price: p.price, rate: p.rate ?? 12, active: row.status === "active" });
  console.log(`  ✓ ${p.title}`);
}

// ───────────── Clicks and sales (only added once) ─────────────
const { count } = await db.from("clicks").select("id", { count: "exact", head: true }).eq("vendor_id", dell.id);
if (!count) {
  console.log("Adding 30 days of demo clicks and sales…");
  const live = productIds.filter((p) => p.active);
  const clicks = Array.from({ length: 64 }, (_, i) => ({
    product_id: live[i % live.length].id,
    vendor_id: dell.id,
    referrer: i % 3 ? "https://accunetinc.net/deals" : "https://www.google.com/",
    user_agent: "Demo visitor",
    created_at: new Date(Date.now() - Math.floor(Math.random() * 30) * DAY - Math.floor(Math.random() * DAY)).toISOString(),
  }));
  const { data: made, error: cErr } = await db.from("clicks").insert(clicks).select("id, product_id, created_at");
  if (cErr) throw cErr;

  const statuses = ["paid", "paid", "approved", "approved", "pending", "pending", "pending", "rejected"];
  const sales = statuses.map((status, i) => {
    const click = made[i * 7];
    const product = live.find((p) => p.id === click.product_id);
    const amount = product.price * (i === 2 ? 3 : 1);
    return {
      vendor_id: dell.id,
      product_id: product.id,
      click_id: click.id,
      order_ref: `DEMO-${1001 + i}`,
      amount,
      commission_rate: product.rate,
      commission: Math.round(amount * product.rate) / 100,
      status,
      source: i % 2 ? "postback" : "vendor",
      created_at: new Date(new Date(click.created_at).getTime() + 3_600_000).toISOString(),
    };
  });
  const { error: sErr } = await db.from("conversions").insert(sales);
  if (sErr) throw sErr;
} else console.log("Demo clicks and sales already exist, kept as they are.");

// ───────────── Optional vendor login ─────────────
function ask(question, hidden = false) {
  if (!process.stdin.isTTY) return Promise.resolve("");
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (hidden) rl._writeToOutput = (s) => rl.output.write(s.startsWith(question) ? s : "*".repeat(s.length ? 1 : 0));
  return new Promise((resolve) => rl.question(question, (a) => { rl.close(); if (hidden) process.stdout.write("\n"); resolve(a.trim()); }));
}

console.log("\nOptional: a login so you can see the vendor dashboard. Use an email that is NOT your admin email.");
const email = (await ask("Vendor login email (Enter to skip): ")).toLowerCase();
if (email) {
  const password = await ask("Vendor password (min 8 characters): ", true);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    console.error("Skipped: enter a valid email and a password of at least 8 characters.");
  } else {
    let userId;
    for (let page = 1; !userId; page++) {
      const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw error;
      userId = data.users.find((u) => u.email?.toLowerCase() === email)?.id;
      if (data.users.length < 200) break;
    }
    const { data: prof } = userId ? await db.from("profiles").select("role").eq("id", userId).maybeSingle() : { data: null };
    if (prof?.role === "admin") {
      console.error("That email is an admin account. Use a different email for the demo vendor.");
    } else {
      if (userId) await db.auth.admin.updateUserById(userId, { password, email_confirm: true });
      else {
        const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Demo Partner Manager" } });
        if (error) throw error;
        userId = data.user.id;
      }
      await db.from("profiles").upsert({ id: userId, email, full_name: "Demo Partner Manager", role: "vendor" });
      await db.from("vendors").update({ user_id: null }).eq("user_id", userId).neq("id", dell.id);
      const { error } = await db.from("vendors").update({ user_id: userId }).eq("id", dell.id);
      if (error) throw error;
      console.log(`Vendor login ready: sign in at /login with ${email}`);
    }
  }
}

console.log(`
Done. Try it:
  • Deals page: /deals shows 5 Dell (Demo) products (the headset waits for approval)
  • Admin > Vendors: Dell (Demo) is approved, Northwind Tech Supplies (Demo) waits for approval
  • Admin > Products: approve the headset to put it live
  • Admin > Commission and Clicks & sales: demo sales in every status
  • Postback test key for Dell (Demo): ${dell.api_key}
Remove all demo data later with:  npm run seed-demo -- --remove
`);
