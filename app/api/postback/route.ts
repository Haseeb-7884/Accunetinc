import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient, isAdminClientConfigured } from "../../lib/supabase/admin";

// Vendors call this from their checkout to report a sale automatically:
// /api/postback?key=VENDOR_KEY&click_id=...&order_id=...&amount=...
async function handle(request: NextRequest) {
  const url = request.nextUrl.searchParams;
  const body = request.method === "POST" ? await request.formData().catch(() => null) : null;
  const get = (k: string) => String(body?.get(k) ?? url.get(k) ?? "").trim();

  if (!isAdminClientConfigured()) return NextResponse.json({ ok: false, error: "not configured" }, { status: 503 });
  const key = get("key");
  const clickId = get("click_id");
  const orderId = get("order_id").slice(0, 120);
  const amount = Number(get("amount"));
  if (!/^[a-f0-9]{36}$/.test(key)) return NextResponse.json({ ok: false, error: "invalid key" }, { status: 401 });
  if (!orderId || !Number.isFinite(amount) || amount <= 0) return NextResponse.json({ ok: false, error: "order_id and a positive amount are required" }, { status: 400 });
  if (clickId && !/^[0-9a-f-]{36}$/i.test(clickId)) return NextResponse.json({ ok: false, error: "invalid click_id" }, { status: 400 });

  const db = createAdminClient();
  const { data: vendor } = await db.from("vendors").select("id").eq("api_key", key).eq("status", "approved").maybeSingle();
  if (!vendor) return NextResponse.json({ ok: false, error: "invalid key" }, { status: 401 });

  const { data, error } = await db.rpc("record_conversion", {
    p_vendor: vendor.id,
    p_product: null,
    p_click: clickId || null,
    p_order: orderId,
    p_amount: amount,
    p_source: "postback",
  });
  if (error) {
    if (error.code === "23505") return NextResponse.json({ ok: true, duplicate: true });
    return NextResponse.json({ ok: false, error: "could not record the sale" }, { status: 400 });
  }
  return NextResponse.json({ ok: true, id: data });
}

export const GET = handle;
export const POST = handle;
