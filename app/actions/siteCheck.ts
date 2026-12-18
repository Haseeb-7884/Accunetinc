"use server";

import { isRateLimited } from "../lib/rateLimit";
import { allowedUrl, follow, request } from "../lib/safeFetch";
import type { CheckId, CheckItem, CheckResult, CheckStatus } from "../lib/siteCheck";

// The Website Checker fetches a public page the visitor names and reviews it.
// Connections go through lib/safeFetch, which refuses private and internal addresses.

// ───────────────────────── HTML helpers ─────────────────────────

const tags = (html: string, tag: string) => html.match(new RegExp(`<${tag}\\b[^>]*>`, "gi")) ?? [];

function attr(tag: string, name: string) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? (m[1] ?? m[2] ?? m[3] ?? "").trim() : null;
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

function meta(metas: string[], key: string) {
  const t = metas.find((m) => (attr(m, "name") ?? attr(m, "property") ?? "").toLowerCase() === key);
  return t ? decode(attr(t, "content") ?? "") : null;
}

const cut = (s: string, n = 70) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

// ───────────────────────── The check ─────────────────────────

export async function checkWebsite(input: string): Promise<CheckResult> {
  let raw = String(input ?? "").trim().slice(0, 300);
  if (!raw) return { ok: false, error: "Please enter your website address." };
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  let start: URL;
  try { start = new URL(raw); } catch { return { ok: false, error: "That doesn't look like a website address. Try something like yourbusiness.com" }; }
  if (!allowedUrl(start)) return { ok: false, error: "Please enter a public website address, such as yourbusiness.com" };

  if (await isRateLimited("sitecheck", 8, 10 * 60_000)) {
    return { ok: false, error: "You've run several checks in a short time. Please wait a few minutes and try again." };
  }

  let page: Awaited<ReturnType<typeof follow>>;
  try {
    page = await follow(start);
  } catch (e) {
    const code = (e as { code?: string }).code;
    // Typed without https and the secure version failed? Try plain http once.
    const certProblem = !!code && (code.startsWith("ERR_TLS") || code.includes("CERT"));
    if (!/^https?:\/\//i.test(String(input).trim()) && code !== "EBLOCKED" && code !== "ENOTFOUND" && !certProblem) {
      try { page = await follow(new URL(start.href.replace(/^https:/, "http:"))); } catch { return { ok: false, error: failMsg(code) }; }
    } else return { ok: false, error: failMsg(code) };
  }

  const type = String(page.headers["content-type"] ?? "");
  if (type && !/html/i.test(type)) return { ok: false, error: "That address didn't return a web page. Please enter your home page address." };
  if (page.status >= 400) return { ok: false, error: `The site answered with an error (status ${page.status}), so we couldn't check the page. Please check the address.` };

  const finalUrl = page.url;
  const secure = finalUrl.protocol === "https:";
  const h = page.headers;
  const header = (k: string) => { const v = h[k]; return Array.isArray(v) ? v.join(", ") : v ?? ""; };

  // Side checks run together: http → https redirect, robots.txt and sitemap.
  const origin = finalUrl.origin;
  const [httpRes, robotsRes] = await Promise.all([
    secure ? request(new URL(`http://${finalUrl.host}/`), "GET", 20_000, 5000).catch(() => null) : Promise.resolve(null),
    follow(new URL("/robots.txt", origin), "GET", 100_000, 5000).catch(() => null),
  ]);
  const robotsOk = !!robotsRes && robotsRes.status === 200 && !/<html/i.test(robotsRes.body) && /user-agent|sitemap|disallow|allow/i.test(robotsRes.body);
  const listed = robotsOk ? robotsRes!.body.match(/^\s*sitemap:\s*(\S+)/im)?.[1] : undefined;
  let sitemapOk = false;
  try {
    const sm = await follow(new URL(listed ?? "/sitemap.xml", origin), "GET", 50_000, 5000);
    sitemapOk = sm.status === 200 && /<(urlset|sitemapindex)\b/i.test(sm.body);
  } catch { /* not found */ }

  const html = page.body.replace(/<!--[\s\S]*?-->/g, "");
  const headEnd = html.search(/<\/head>/i);
  const head = headEnd > 0 ? html.slice(0, headEnd) : html.slice(0, 20_000);
  const metas = tags(html, "meta");
  const links = tags(html, "link");
  const items: CheckItem[] = [];
  const add = (id: CheckId, status: CheckStatus, value?: string) => items.push({ id, status, value });

  // Security
  add("https", secure ? "pass" : "fail", secure ? undefined : "Loads over http://");
  if (secure) {
    const loc = String(httpRes?.headers.location ?? "");
    if (httpRes) add("http-redirect", httpRes.status >= 300 && httpRes.status < 400 && loc.startsWith("https:") ? "pass" : "warn", httpRes.status >= 300 && httpRes.status < 400 ? undefined : "http:// version doesn't redirect");
  } else add("http-redirect", "fail", "No secure version to send visitors to");
  const hsts = header("strict-transport-security");
  add("hsts", hsts ? "pass" : secure ? "warn" : "fail", hsts ? undefined : "Header missing");
  const csp = header("content-security-policy");
  add("csp", csp ? "pass" : "warn", csp ? undefined : "Header missing");
  add("nosniff", /nosniff/i.test(header("x-content-type-options")) ? "pass" : "warn", /nosniff/i.test(header("x-content-type-options")) ? undefined : "Header missing");
  add("clickjacking", header("x-frame-options") || /frame-ancestors/i.test(csp) ? "pass" : "warn", header("x-frame-options") || /frame-ancestors/i.test(csp) ? undefined : "Header missing");
  add("referrer", header("referrer-policy") || metas.some((m) => attr(m, "name")?.toLowerCase() === "referrer") ? "pass" : "warn");
  const powered = header("x-powered-by");
  const server = header("server");
  const leak = powered || (/\d/.test(server) ? server : "");
  add("server-leak", leak ? "warn" : "pass", leak ? cut(powered ? `X-Powered-By: ${powered}` : `Server: ${server}`, 50) : undefined);
  if (secure) {
    const insecure = [...tags(html, "script"), ...tags(html, "img"), ...tags(html, "iframe"), ...links.filter((l) => /stylesheet/i.test(attr(l, "rel") ?? ""))]
      .filter((t) => /^http:\/\//i.test(attr(t, "src") ?? attr(t, "href") ?? "")).length;
    add("mixed-content", insecure ? "fail" : "pass", insecure ? `${insecure} file${insecure > 1 ? "s" : ""} over http://` : undefined);
  }

  // Search (SEO)
  const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  add("title", !title ? "fail" : title.length < 10 || title.length > 65 ? "warn" : "pass", title ? `"${cut(title)}" (${title.length} characters)` : "Missing");
  const desc = meta(metas, "description");
  add("description", !desc ? "fail" : desc.length < 50 || desc.length > 165 ? "warn" : "pass", desc ? `${desc.length} characters` : "Missing");
  const h1 = tags(html, "h1").length;
  add("h1", h1 === 1 ? "pass" : h1 === 0 ? "fail" : "warn", h1 === 1 ? undefined : h1 === 0 ? "No H1 found" : `${h1} H1 headings`);
  add("canonical", links.some((l) => /\bcanonical\b/i.test(attr(l, "rel") ?? "")) ? "pass" : "warn", links.some((l) => /\bcanonical\b/i.test(attr(l, "rel") ?? "")) ? undefined : "Missing");
  const noindex = /noindex/i.test(meta(metas, "robots") ?? "") || /noindex/i.test(header("x-robots-tag"));
  add("noindex", noindex ? "fail" : "pass", noindex ? "Page is set to noindex" : undefined);
  add("robots", robotsOk ? "pass" : "warn", robotsOk ? undefined : "Not found");
  add("sitemap", sitemapOk ? "pass" : "warn", sitemapOk ? undefined : "Not found");
  const og = [meta(metas, "og:title"), meta(metas, "og:image")].filter(Boolean).length;
  add("social", og === 2 ? "pass" : "warn", og === 2 ? undefined : og === 1 ? "Partly set" : "Missing");
  add("schema", /application\/ld\+json/i.test(html) || /itemtype=["']https?:\/\/schema\.org/i.test(html) ? "pass" : "warn");

  // Speed
  add("response", page.ttfb < 800 ? "pass" : page.ttfb < 1800 ? "warn" : "fail", `${(page.ttfb / 1000).toFixed(2)} s`);
  const kb = Math.round(page.body.length / 1024);
  add("page-size", kb < 300 ? "pass" : kb < 1000 ? "warn" : "fail", `${kb} KB of HTML`);
  const enc = header("content-encoding");
  add("compression", /gzip|br|deflate|zstd/i.test(enc) ? "pass" : "warn", enc ? enc : kb < 10 ? undefined : "Not compressed");
  const blocking = tags(head, "script").filter((s) => attr(s, "src") && !/\s(async|defer)\b/i.test(s) && !/type\s*=\s*["']?module/i.test(s)).length;
  add("blocking-scripts", blocking <= 2 ? "pass" : "warn", blocking ? `${blocking} in the page head` : undefined);
  const imgs = tags(html, "img");
  const lazy = imgs.filter((i) => /loading\s*=\s*["']?lazy/i.test(i) || attr(i, "data-src")).length;
  add("lazy-images", imgs.length <= 4 || lazy > 0 ? "pass" : "warn", imgs.length > 4 && !lazy ? `${imgs.length} images, none lazy` : undefined);

  // Mobile & accessibility
  const vp = meta(metas, "viewport") ?? "";
  add("viewport", /width\s*=\s*device-width/i.test(vp) ? "pass" : "fail", /width\s*=\s*device-width/i.test(vp) ? undefined : "Viewport tag missing");
  const noAlt = imgs.filter((i) => attr(i, "alt") === null).length;
  add("alt", noAlt === 0 ? "pass" : noAlt / imgs.length > 0.5 ? "fail" : "warn", imgs.length ? `${noAlt} of ${imgs.length} images missing alt` : "No images");
  const lang = attr(tags(html, "html")[0] ?? "", "lang");
  add("lang", lang ? "pass" : "warn", lang ? lang : "Missing");
  add("favicon", links.some((l) => /\bicon\b/i.test(attr(l, "rel") ?? "")) ? "pass" : "warn");

  const points = { pass: 1, warn: 0.5, fail: 0 };
  const score = Math.round((100 * items.reduce((s, i) => s + points[i.status], 0)) / items.length);

  return {
    ok: true,
    report: { url: start.href, finalUrl: finalUrl.href, status: page.status, ms: page.ttfb, sizeKb: kb, score, items },
  };
}

function failMsg(code?: string) {
  if (code === "EBLOCKED") return "Please enter a public website address, such as yourbusiness.com";
  if (code === "ENOTFOUND" || code === "EAI_AGAIN") return "We couldn't find that website. Please check the address for typos.";
  if (code === "ETIMEDOUT") return "The website took too long to answer. It may be down or very slow. Please try again.";
  if (code === "EREDIRECTS") return "That address keeps redirecting, so we couldn't load the page.";
  if (code?.startsWith("ERR_TLS") || code?.includes("CERT")) return "The website's security certificate isn't valid, so browsers will warn visitors. Our team can fix this for you.";
  return "We couldn't load that website. Please check the address and try again.";
}
