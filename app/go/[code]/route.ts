import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient, isAdminClientConfigured } from "../../lib/supabase/admin";

// Affiliate redirect: logs the click, then sends the visitor to the vendor with ref + click_id.
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const fallback = new URL("/deals", request.url);
  if (!isAdminClientConfigured() || !/^[a-z0-9]{4,20}$/i.test(code)) return NextResponse.redirect(fallback);

  const db = createAdminClient();
  const { data: product } = await db.from("products").select("id, vendor_id, destination_url, status, vendors(status)").eq("code", code).maybeSingle();
  if (!product || product.status !== "active") return NextResponse.redirect(fallback);
  // Products of vendors that aren't approved (pending or suspended) never send traffic.
  const vendor = product.vendors as unknown as { status: string } | null;
  if (product.vendor_id && vendor?.status !== "approved") return NextResponse.redirect(fallback);

  const { data: click } = await db
    .from("clicks")
    .insert({
      product_id: product.id,
      vendor_id: product.vendor_id,
      referrer: request.headers.get("referer")?.slice(0, 500) ?? null,
      user_agent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
    })
    .select("id")
    .single();

  let target: URL;
  try {
    target = new URL(product.destination_url);
    if (!/^https?:$/.test(target.protocol)) throw new Error("bad protocol");
  } catch {
    return NextResponse.redirect(fallback);
  }
  target.searchParams.set("ref", "accunet");
  if (click?.id) target.searchParams.set("click_id", click.id);

  const res = NextResponse.redirect(target, 302);
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}
