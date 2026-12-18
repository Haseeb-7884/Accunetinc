"use server";

import { Resolver } from "node:dns/promises";
import type { CaaRecord, MxRecord } from "node:dns";
import net from "node:net";
import tls from "node:tls";
import { isRateLimited } from "../lib/rateLimit";
import { allowedUrl, follow, isPrivate, request, safeLookup } from "../lib/safeFetch";
import type { ToolItem, ToolResult, ToolStatus } from "../lib/domainTools";

// Two free checks that use public DNS and the site's own HTTPS answer, so every result
// is real data about the visitor's domain:
//  - checkEmail: who hosts the domain's email and whether MX, SPF, DKIM and DMARC are right.
//  - checkCloud: where the site is hosted and how its HTTPS, certificate, CDN and DNS look.

// DNS lookups. The machine's own DNS server is tried first; if it can't answer (some
// networks only allow it for the browser, or it's a local proxy), public resolvers are
// used. "No such record" is a real answer and is never retried. Any other failure is
// reported as "couldn't check", never shown to the visitor as a missing record.
const ANSWERED = new Set(["ENODATA", "ENOTFOUND", "ENONAME"]);
const systemDns = new Resolver({ timeout: 3000, tries: 1 });
const publicDns = new Resolver({ timeout: 4000, tries: 2 });
publicDns.setServers(["1.1.1.1", "8.8.8.8", "1.0.0.1", "8.8.4.4"]);
let systemBroken = false;

class DnsDown extends Error {}

async function ask<T>(fn: (r: Resolver) => Promise<T>): Promise<T> {
  if (!systemBroken) {
    try { return await fn(systemDns); } catch (e) {
      if (ANSWERED.has((e as { code?: string }).code ?? "")) throw e;
      systemBroken = true;
    }
  }
  try { return await fn(publicDns); } catch (e) {
    if (ANSWERED.has((e as { code?: string }).code ?? "")) throw e;
    throw new DnsDown((e as Error).message);
  }
}

const dns = {
  resolveMx: (n: string) => ask<MxRecord[]>((r) => r.resolveMx(n)),
  resolveTxt: (n: string) => ask<string[][]>((r) => r.resolveTxt(n)),
  resolveCname: (n: string) => ask<string[]>((r) => r.resolveCname(n)),
  resolve4: (n: string) => ask<string[]>((r) => r.resolve4(n)),
  resolve6: (n: string) => ask<string[]>((r) => r.resolve6(n)),
  resolveNs: (n: string) => ask<string[]>((r) => r.resolveNs(n)),
  resolveCaa: (n: string) => ask<CaaRecord[]>((r) => r.resolveCaa(n)),
  reverse: (ip: string) => ask<string[]>((r) => r.reverse(ip)),
};

/** "No such record" becomes the fallback; a DNS outage is passed on so the check can say so. */
const none = <T,>(fallback: T) => (e: unknown): T => { if (e instanceof DnsDown) throw e; return fallback; };
const DNS_DOWN = "We couldn't reach the DNS servers to check that domain just now. Please try again in a minute.";

const HOST = /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/** Accepts "you@acme.com", "https://www.acme.com/page" or "acme.com". */
function toDomain(input: string) {
  let s = String(input ?? "").trim().toLowerCase().slice(0, 300);
  if (s.includes("@") && !s.includes("/")) s = s.split("@").pop() ?? "";
  s = s.replace(/^[a-z]+:\/\//, "").split(/[/?#]/)[0].replace(/:\d+$/, "").replace(/\.$/, "");
  return HOST.test(s) ? s : null;
}

const txt = (name: string) => dns.resolveTxt(name).then((r) => r.map((parts) => parts.join("")), none([] as string[]));
/** For optional records (DKIM selectors, MTA-STS…): any failure just means "not found". */
const txtSoft = (name: string) => dns.resolveTxt(name).then((r) => r.map((parts) => parts.join("")), () => [] as string[]);
const cut = (s: string, n = 90) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const scoreOf = (items: ToolItem[]) => {
  const graded = items.filter((i) => i.status !== "info");
  const pts: Record<ToolStatus, number> = { pass: 1, warn: 0.5, fail: 0, info: 0 };
  return graded.length ? Math.round((100 * graded.reduce((s, i) => s + pts[i.status], 0)) / graded.length) : 0;
};

async function guard(input: string): Promise<{ domain: string } | { error: string }> {
  const domain = toDomain(input);
  if (!domain) return { error: "Please enter a domain, such as yourbusiness.com" };
  if (/\.(local|localhost|internal|lan|home|corp|test|invalid|example)$/.test(domain)) return { error: "Please enter a public domain, such as yourbusiness.com" };
  if (await isRateLimited("domaincheck", 10, 10 * 60_000)) return { error: "You've run several checks in a short time. Please wait a few minutes and try again." };
  return { domain };
}

// ───────────────────────── Email setup ─────────────────────────

const MAIL_PROVIDERS: [RegExp, string, string?][] = [
  [/(aspmx\.l\.google\.com|googlemail\.com|smtp\.google\.com)$/, "Google Workspace", "_spf.google.com"],
  [/mail\.protection\.outlook\.com$/, "Microsoft 365", "spf.protection.outlook.com"],
  [/zoho\.(com|eu|in)$/, "Zoho Mail", "zoho"],
  [/(protonmail\.ch|proton\.me)$/, "Proton Mail", "protonmail.ch"],
  [/secureserver\.net$/, "GoDaddy email", "secureserver.net"],
  [/mimecast\.com$/, "Mimecast (email security)"],
  [/pphosted\.com$/, "Proofpoint (email security)"],
  [/barracudanetworks\.com$/, "Barracuda (email security)"],
  [/messagingengine\.com$/, "Fastmail", "messagingengine.com"],
  [/(yahoodns\.net)$/, "Yahoo email"],
  [/(icloud\.com)$/, "iCloud Mail", "icloud.com"],
  [/(emailsrvr\.com)$/, "Rackspace email", "emailsrvr.com"],
];

const DKIM_SELECTORS = ["google", "selector1", "selector2", "default", "k1", "s1", "s2", "dkim", "mail", "zoho", "protonmail"];

/** Counts the DNS lookups an SPF record causes (the limit is 10), following includes. */
async function spfLookups(record: string, depth = 0, seen = new Set<string>()): Promise<number> {
  if (depth > 4) return 0;
  let n = 0;
  for (const term of record.split(/\s+/).slice(1)) {
    const t = term.replace(/^[+~?-]/, "").toLowerCase();
    const inc = t.match(/^(?:include:|redirect=)(.+)$/)?.[1];
    if (inc) {
      n++;
      if (seen.has(inc)) continue;
      seen.add(inc);
      const child = (await txtSoft(inc)).find((r) => /^v=spf1\b/i.test(r));
      if (child) n += await spfLookups(child, depth + 1, seen);
    } else if (/^(a|mx|ptr|exists)([:/]|$)/.test(t)) n++;
  }
  return n;
}

export async function checkEmail(input: string): Promise<ToolResult> {
  try { return await emailReport(input); } catch (e) {
    if (e instanceof DnsDown) return { ok: false, error: DNS_DOWN };
    console.error("email check failed", e);
    return { ok: false, error: "Something went wrong while checking that domain. Please try again." };
  }
}

async function emailReport(input: string): Promise<ToolResult> {
  const g = await guard(input);
  if ("error" in g) return { ok: false, error: g.error };
  const { domain } = g;
  // A full address was typed: we check its domain. Mail servers don't tell outside
  // checks whether one mailbox exists, so we say so instead of implying it's valid.
  const raw = String(input ?? "").trim().toLowerCase();
  const address = /^[^\s@/]+@[^\s@/]+$/.test(raw) ? raw.slice(0, 120) : undefined;

  const [mx, root, dmarc, mtaSts, tlsRpt, autodiscover] = await Promise.all([
    dns.resolveMx(domain).catch((e: unknown) => { if (e instanceof DnsDown) throw e; return (e as { code?: string }).code === "ENOTFOUND" ? null : []; }),
    txt(domain),
    txt(`_dmarc.${domain}`),
    txtSoft(`_mta-sts.${domain}`),
    txtSoft(`_smtp._tls.${domain}`),
    dns.resolveCname(`autodiscover.${domain}`).catch(none([] as string[])),
  ]);
  if (mx === null && !root.length) return { ok: false, error: "We couldn't find that domain. Please check the spelling." };

  const items: ToolItem[] = [];
  const mxHosts = (mx ?? []).sort((a, b) => a.priority - b.priority).map((m) => m.exchange.toLowerCase().replace(/\.$/, ""));
  const nullMx = mxHosts.length === 1 && mxHosts[0] === "";
  const match = mxHosts.map((h) => MAIL_PROVIDERS.find(([re]) => re.test(h))).find(Boolean);
  const provider = match?.[1] ?? (mxHosts.length && !nullMx ? `Other (${mxHosts[0]})` : "No email service");
  const isGoogle = provider === "Google Workspace";
  const isMs = provider === "Microsoft 365";

  // Delivery
  items.push({
    id: "mx", group: "Delivery", title: "MX records (where email is delivered)",
    status: mxHosts.length && !nullMx ? "pass" : "fail",
    value: nullMx ? "Domain says it doesn't receive email" : mxHosts.length ? cut(mxHosts.slice(0, 3).join(", ")) : "None found",
    why: "MX records tell the world which servers receive email for your domain. Without them, email sent to you bounces.",
    fix: mxHosts.length && !nullMx ? undefined : "Add the MX records your email provider gives you (Google Workspace and Microsoft 365 both show them in the admin console).",
  });
  items.push({
    id: "provider", group: "Delivery", title: "Email provider", status: "info", value: provider,
    why: "Detected from your MX records. Security services like Mimecast or Proofpoint sit in front of the real mailbox provider.",
  });
  if (mxHosts.length > 0 && !nullMx) {
    // Microsoft 365 and Google's smtp.google.com are redundant behind a single name.
    const redundant = mxHosts.length > 1 || isMs || (isGoogle && mxHosts[0] === "smtp.google.com");
    items.push({
      id: "mx-backup", group: "Delivery", title: "Backup mail servers",
      status: redundant ? "pass" : "warn",
      value: `${mxHosts.length} MX record${mxHosts.length > 1 ? "s" : ""}`,
      why: "More than one mail server (or a provider that is redundant behind one name) keeps email arriving if one server is down.",
      fix: redundant ? undefined : "Add the full set of MX records your email provider lists.",
    });
  }

  // Sender protection
  const spfs = root.filter((r) => /^v=spf1\b/i.test(r));
  const spf = spfs[0];
  const expected = match?.[2];
  let spfStatus: ToolStatus = "pass";
  let spfValue = spf ? cut(spf) : "Missing";
  let spfFix: string | undefined;
  if (!spf) { spfStatus = "fail"; spfFix = `Add one TXT record on ${domain} starting with v=spf1 that lists your email provider${isGoogle ? ", e.g. v=spf1 include:_spf.google.com ~all" : isMs ? ", e.g. v=spf1 include:spf.protection.outlook.com -all" : ""}.`; }
  else if (spfs.length > 1) { spfStatus = "fail"; spfValue = `${spfs.length} SPF records`; spfFix = "Merge them into a single v=spf1 record. Two SPF records make both invalid."; }
  else if (/[+]all\b|\s\?all\b/i.test(spf) || !/all\b|redirect=/i.test(spf)) { spfStatus = "warn"; spfFix = "End the record with ~all (soft fail) or -all (hard fail) so unlisted servers aren't trusted."; }
  else if (expected && !spf.toLowerCase().includes(expected)) { spfStatus = "warn"; spfFix = `Your SPF record doesn't include your provider. Add include:${expected}.`; }
  items.push({
    id: "spf", group: "Sender protection", title: "SPF record", status: spfStatus, value: spfValue, fix: spfFix,
    why: "SPF lists the servers allowed to send email as your domain. Without it, your email lands in spam more often and anyone can pretend to be you.",
  });
  if (spf && spfs.length === 1) {
    const n = await spfLookups(spf);
    items.push({
      id: "spf-lookups", group: "Sender protection", title: "SPF stays under 10 lookups",
      status: n <= 10 ? "pass" : "fail", value: `${n} DNS lookup${n === 1 ? "" : "s"}`,
      why: "SPF stops working if checking it takes more than 10 DNS lookups, so all your email can fail SPF at once.",
      fix: n <= 10 ? undefined : "Remove services you no longer use from the record, or replace includes with ip4:/ip6: ranges.",
    });
  }

  const dkimHits = (await Promise.all(DKIM_SELECTORS.map(async (s) => ((await txtSoft(`${s}._domainkey.${domain}`)).some((r) => /p=/.test(r)) ? s : null)))).filter(Boolean) as string[];
  items.push({
    id: "dkim", group: "Sender protection", title: "DKIM signing",
    status: dkimHits.length ? "pass" : "warn",
    value: dkimHits.length ? `Found selector${dkimHits.length > 1 ? "s" : ""}: ${dkimHits.join(", ")}` : "Not found at common selectors",
    why: "DKIM adds a digital signature to every email so receivers can tell it really came from you and wasn't changed.",
    fix: dkimHits.length ? undefined : isGoogle
      ? "In the Google Admin console go to Apps › Google Workspace › Gmail › Authenticate email, generate a key and publish the google._domainkey TXT record."
      : isMs
        ? "In Microsoft Defender go to Email authentication settings › DKIM, then add the selector1 and selector2 CNAME records and turn signing on."
        : "Turn on DKIM in your email provider's settings and publish the record it gives you. (If you use a custom selector, it may already be set up.)",
  });

  const dm = dmarc.find((r) => /^v=DMARC1\b/i.test(r));
  const policy = dm?.match(/\bp\s*=\s*(\w+)/i)?.[1]?.toLowerCase();
  items.push({
    id: "dmarc", group: "Sender protection", title: "DMARC policy",
    status: !dm ? "fail" : policy === "reject" || policy === "quarantine" ? "pass" : "warn",
    value: dm ? `p=${policy ?? "?"}${/\brua=/i.test(dm) ? ", reports on" : ""}` : "Missing",
    why: "DMARC tells receivers what to do with email that fails SPF and DKIM. Gmail and Yahoo now require it for bulk senders, and it is the main defence against people spoofing your domain.",
    fix: !dm
      ? `Add a TXT record at _dmarc.${domain}: v=DMARC1; p=none; rua=mailto:dmarc@${domain}. Review the reports, then move to p=quarantine.`
      : policy === "reject" || policy === "quarantine" ? undefined
        : "p=none only monitors. Once your reports show your real email passing, change it to p=quarantine, then p=reject.",
  });

  // Extras
  items.push({
    id: "mta-sts", group: "Extra protection", title: "MTA-STS and TLS reporting",
    status: mtaSts.some((r) => /^v=STSv1/i.test(r)) ? "pass" : "warn",
    value: [mtaSts.some((r) => /^v=STSv1/i.test(r)) ? "MTA-STS on" : "MTA-STS off", tlsRpt.some((r) => /^v=TLSRPTv1/i.test(r)) ? "TLS reports on" : "TLS reports off"].join(", "),
    why: "MTA-STS makes other mail servers use an encrypted connection when they deliver to you, so email can't be read on the way.",
    fix: mtaSts.some((r) => /^v=STSv1/i.test(r)) ? undefined : "Publish an MTA-STS policy file and the _mta-sts TXT record. Our team can set this up for you.",
  });
  if (isMs) {
    const ok = autodiscover.some((c) => /autodiscover\.outlook\.com\.?$/i.test(c));
    items.push({
      id: "autodiscover", group: "Extra protection", title: "Outlook Autodiscover",
      status: ok ? "pass" : "warn", value: ok ? "Points to Microsoft 365" : "Not set",
      why: "Autodiscover lets Outlook and phones set up mailboxes automatically from just an email address.",
      fix: ok ? undefined : `Add a CNAME record: autodiscover.${domain} → autodiscover.outlook.com.`,
    });
  }

  const score = scoreOf(items);
  const problems = items.filter((i) => i.status === "fail").length;
  return {
    ok: true,
    report: {
      kind: "email", domain, headline: provider, score, items, address,
      sub: problems ? `${problems} problem${problems > 1 ? "s" : ""} could send your email to spam or let others send as you.` : "Your domain's email records look healthy.",
    },
  };
}

// ───────────────────────── Cloud hosting ─────────────────────────

const HOSTS: [RegExp, string][] = [
  [/cloudfront\.net$/, "Amazon Web Services (CloudFront)"],
  [/(elb|elasticbeanstalk|awsglobalaccelerator|amplifyapp|amazonaws)\.com$/, "Amazon Web Services"],
  [/(azurewebsites\.net|azurefd\.net|azureedge\.net|trafficmanager\.net|cloudapp\.azure\.com|cloudapp\.net|azurestaticapps\.net|windows\.net)$/, "Microsoft Azure"],
  [/(googleusercontent\.com|appspot\.com|run\.app|web\.app|firebaseapp\.com|ghs\.googlehosted\.com|googlehosted\.com|1e100\.net)$/, "Google Cloud"],
  [/(vercel-dns\.com|vercel\.app|now\.sh)$/, "Vercel"],
  [/(netlify\.app|netlify\.com|netlifyglobalcdn\.com)$/, "Netlify"],
  [/(cloudflare\.net|pages\.dev|workers\.dev)$/, "Cloudflare"],
  [/(herokuapp\.com|herokudns\.com)$/, "Heroku"],
  [/(digitaloceanspaces\.com|ondigitalocean\.app)$/, "DigitalOcean"],
  [/(github\.io)$/, "GitHub Pages"],
  [/(wpengine\.com|wpenginepowered\.com)$/, "WP Engine"],
  [/(fastly\.net|fastlylb\.net)$/, "Fastly"],
  [/(akamaiedge\.net|akamai\.net|edgekey\.net|edgesuite\.net)$/, "Akamai"],
  [/(secureserver\.net)$/, "GoDaddy"],
  [/(shopify\.com|myshopify\.com)$/, "Shopify"],
  [/(squarespace\.com)$/, "Squarespace"],
  [/(wixdns\.net|wix\.com)$/, "Wix"],
  [/(linode\.com|linodeusercontent\.com)$/, "Akamai Cloud (Linode)"],
  [/(hostgator\.com|bluehost\.com|websitewelcome\.com|unifiedlayer\.com)$/, "Newfold (Bluehost / HostGator)"],
];

const DNS_HOSTS: [RegExp, string][] = [
  [/awsdns/, "Amazon Route 53"],
  [/(azure-dns\.(com|net|org|info))$/, "Azure DNS"],
  [/(googledomains\.com|ns-cloud-[a-z0-9]+\.googledomains\.com)$/, "Google Cloud DNS"],
  [/cloudflare\.com$/, "Cloudflare"],
  [/(domaincontrol\.com)$/, "GoDaddy"],
  [/(registrar-servers\.com)$/, "Namecheap"],
  [/(vercel-dns\.com)$/, "Vercel"],
  [/(nsone\.net)$/, "NS1"],
  [/(dnsmadeeasy\.com)$/, "DNS Made Easy"],
  [/(ultradns\.(com|net|org|biz))$/, "UltraDNS"],
  [/(digitalocean\.com)$/, "DigitalOcean"],
  [/(wixdns\.net)$/, "Wix"],
];

const pick = (names: string[], table: [RegExp, string][]) => names.map((n) => table.find(([re]) => re.test(n.toLowerCase().replace(/\.$/, "")))?.[1]).find(Boolean);

/**
 * Looks a record up on the name, then on each parent (shop.acme.co.uk → acme.co.uk → co.uk).
 * Name servers live on the registered domain, and CAA records apply to all names below them.
 */
async function upTree<T>(name: string, fn: (n: string) => Promise<T[]>): Promise<T[]> {
  const labels = name.split(".");
  for (let i = 0; i < labels.length - 1; i++) {
    const found = await fn(labels.slice(i).join(".")).catch(() => [] as T[]);
    if (found.length) return found;
  }
  return [];
}

/** Follows the CNAME chain for a name (a few steps), returning every name on it. */
async function cnameChain(name: string) {
  const out: string[] = [];
  let cur = name;
  for (let i = 0; i < 6; i++) {
    const next = (await dns.resolveCname(cur).catch(() => [] as string[]))[0];
    if (!next) break;
    out.push(next.toLowerCase());
    cur = next;
  }
  return out;
}

type TlsInfo = { protocol: string | null; alpn: string | false | null; validTo?: string; issuer?: string; authorized: boolean; error?: string };

function tlsProbe(host: string): Promise<TlsInfo> {
  return new Promise((resolve) => {
    const socket = tls.connect({ host, port: 443, servername: host, lookup: safeLookup, ALPNProtocols: ["h2", "http/1.1"], timeout: 8000, rejectUnauthorized: false });
    const done = (info: TlsInfo) => { socket.destroy(); resolve(info); };
    socket.once("secureConnect", () => {
      const cert = socket.getPeerCertificate();
      const issuer = cert?.issuer ? (Array.isArray(cert.issuer.O) ? cert.issuer.O[0] : cert.issuer.O) ?? (Array.isArray(cert.issuer.CN) ? cert.issuer.CN[0] : cert.issuer.CN) : undefined;
      done({ protocol: socket.getProtocol(), alpn: socket.alpnProtocol, validTo: cert?.valid_to, issuer, authorized: socket.authorized, error: socket.authorizationError ? String(socket.authorizationError) : undefined });
    });
    socket.once("timeout", () => done({ protocol: null, alpn: null, authorized: false, error: "timeout" }));
    socket.once("error", (e: NodeJS.ErrnoException) => done({ protocol: null, alpn: null, authorized: false, error: e.code ?? e.message }));
  });
}

export async function checkCloud(input: string): Promise<ToolResult> {
  try { return await cloudReport(input); } catch (e) {
    if (e instanceof DnsDown) return { ok: false, error: DNS_DOWN };
    console.error("hosting check failed", e);
    return { ok: false, error: "Something went wrong while checking that site. Please try again." };
  }
}

async function cloudReport(input: string): Promise<ToolResult> {
  const g = await guard(input);
  if ("error" in g) return { ok: false, error: g.error };
  let host = g.domain;
  if (!allowedUrl(new URL(`https://${host}/`))) return { ok: false, error: "Please enter a public domain, such as yourbusiness.com" };

  // Use www. if the bare domain has no address but www does.
  let [v4, v6] = await Promise.all([dns.resolve4(host).catch(none([] as string[])), dns.resolve6(host).catch(() => [] as string[])]);
  if (!v4.length && !v6.length && !host.startsWith("www.")) {
    const w = await dns.resolve4(`www.${host}`).catch(none([] as string[]));
    if (w.length) { host = `www.${host}`; v4 = w; v6 = await dns.resolve6(host).catch(() => []); }
  }
  if (!v4.length && !v6.length) return { ok: false, error: "We couldn't find a website at that address. Please check the spelling." };
  if ([...v4, ...v6].some((ip) => net.isIP(ip) && isPrivate(ip))) return { ok: false, error: "Please enter a public domain, such as yourbusiness.com" };

  const apex = host.replace(/^www\./, "");
  const [chain, ns, caa, rdns, probe, page, plain] = await Promise.all([
    cnameChain(host),
    upTree(apex, (n) => dns.resolveNs(n)),
    upTree(apex, (n) => dns.resolveCaa(n)),
    v4[0] ? dns.reverse(v4[0]).catch(() => [] as string[]) : Promise.resolve([] as string[]),
    tlsProbe(host),
    follow(new URL(`https://${host}/`), "GET", 200_000, 9000).catch(() => null),
    request(new URL(`http://${host}/`), "GET", 20_000, 5000).catch(() => null),
  ]);

  const h = page?.headers ?? {};
  const hv = (k: string) => { const v = h[k]; return Array.isArray(v) ? v.join(", ") : String(v ?? ""); };
  const server = hv("server").toLowerCase();
  const via = hv("via").toLowerCase();

  // Hosting: CNAMEs first, then response headers, then reverse DNS of the IP.
  let hostName = pick(chain, HOSTS);
  let cdn: string | undefined;
  if (h["cf-ray"]) cdn = "Cloudflare";
  else if (h["x-amz-cf-id"] || /cloudfront/.test(via)) cdn = "Amazon CloudFront";
  else if (h["x-azure-ref"] || h["x-msedge-ref"]) cdn = "Azure Front Door";
  else if (/google/.test(via) || h["x-goog-generation"] || server === "gws" || server === "google frontend") cdn = "Google Cloud CDN";
  else if (h["x-vercel-id"]) cdn = "Vercel Edge Network";
  else if (h["x-nf-request-id"]) cdn = "Netlify Edge";
  else if (h["x-served-by"] && /cache-/.test(hv("x-served-by"))) cdn = "Fastly";
  else if (h["x-akamai-transformed"] || /akamai/.test(server)) cdn = "Akamai";
  else if (/cloudfront|akamai|fastly|azureedge|azurefd/.test(chain.join(" "))) cdn = pick(chain, HOSTS);
  if (!hostName) {
    if (/amazons3|awselb/.test(server) || h["x-amz-request-id"] || h["x-amz-cf-id"]) hostName = "Amazon Web Services";
    else if (h["x-azure-ref"] || (/microsoft-iis|azure/.test(server) && h["x-ms-request-id"])) hostName = "Microsoft Azure";
    else if (h["x-vercel-id"]) hostName = "Vercel";
    else if (h["x-nf-request-id"]) hostName = "Netlify";
    else if (/google frontend|gws/.test(server) || h["x-cloud-trace-context"]) hostName = "Google Cloud";
    else hostName = pick(rdns, HOSTS) ?? (rdns[0] ? pick(rdns, [[/amazonaws\.com$/, "Amazon Web Services"], [/googleusercontent\.com$/, "Google Cloud"]]) : undefined);
  }
  if (!hostName && cdn === "Cloudflare") hostName = "Behind Cloudflare (origin hidden)";
  const dnsHost = pick(ns, DNS_HOSTS) ?? (ns[0] ? ns[0].replace(/\.$/, "") : "Unknown");
  const big3 = /Amazon|Azure|Google Cloud/.test(hostName ?? "");

  const items: ToolItem[] = [];
  items.push({
    id: "host", group: "Where it runs", title: "Hosting provider", status: "info",
    value: hostName ?? (rdns[0] ? `Not recognised (${cut(rdns[0], 50)})` : "Not recognised"),
    why: "Worked out from your DNS records, the server's answer and the owner of its IP address. A CDN in front of a site can hide the real host.",
  });
  items.push({ id: "dns-host", group: "Where it runs", title: "DNS provider", status: "info", value: dnsHost, why: "The company that answers DNS lookups for your domain. Fast, reliable DNS keeps your site and email reachable." });
  items.push({
    id: "ipv6", group: "Where it runs", title: "IPv6 support", status: v6.length ? "pass" : "warn",
    value: `${v4.length} IPv4, ${v6.length} IPv6 address${v6.length === 1 ? "" : "es"}`,
    why: "A growing share of mobile and home networks prefer IPv6. Supporting it can make your site faster for them.",
    fix: v6.length ? undefined : "Turn on IPv6 at your host or CDN (one setting on CloudFront, Azure Front Door, Google Cloud load balancers and Cloudflare).",
  });

  // Security
  const days = probe.validTo ? Math.floor((Date.parse(probe.validTo) - Date.now()) / 86_400_000) : null;
  items.push({
    id: "cert", group: "Security", title: "SSL certificate",
    status: !probe.protocol || !probe.authorized || days === null ? "fail" : days < 7 ? "fail" : days < 21 ? "warn" : "pass",
    value: !probe.protocol ? "No secure connection on port 443" : !probe.authorized ? `Not trusted (${cut(probe.error ?? "invalid", 50)})` : `${probe.issuer ?? "Valid"}, expires in ${days} day${days === 1 ? "" : "s"}`,
    why: "An expired or untrusted certificate makes browsers show a full-page security warning, and most visitors leave.",
    fix: probe.authorized && days !== null && days >= 21 ? undefined : "Renew the certificate or turn on automatic renewal (AWS Certificate Manager, Azure managed certificates, Google-managed certificates and Let's Encrypt all renew for free).",
  });
  items.push({
    id: "tls", group: "Security", title: "Modern TLS version",
    status: probe.protocol === "TLSv1.3" ? "pass" : probe.protocol === "TLSv1.2" ? "pass" : "fail",
    value: probe.protocol ?? "No connection",
    why: "TLS 1.2 and 1.3 are the secure versions of the protocol behind HTTPS. Older versions are blocked by modern browsers.",
    fix: probe.protocol === "TLSv1.3" || probe.protocol === "TLSv1.2" ? undefined : "Set the minimum TLS version to 1.2 on your load balancer, CDN or web server.",
  });
  const redirects = !!plain && plain.status >= 300 && plain.status < 400 && /^https:/i.test(String(plain.headers.location ?? ""));
  items.push({
    id: "redirect", group: "Security", title: "HTTP sends visitors to HTTPS",
    status: redirects ? "pass" : plain ? "warn" : "pass", value: redirects ? undefined : plain ? `http:// answers with status ${plain.status}` : "http:// is closed",
    why: "People and old links that use http:// should land on the secure version of your site.",
    fix: redirects || !plain ? undefined : "Add a permanent (301) redirect from http:// to https:// at your load balancer, CDN or web server.",
  });
  items.push({
    id: "hsts", group: "Security", title: "HSTS header", status: hv("strict-transport-security") ? "pass" : "warn",
    value: hv("strict-transport-security") ? cut(hv("strict-transport-security"), 50) : page ? "Header missing" : "Couldn't load the page",
    why: "HSTS tells browsers to always use HTTPS for your site, which blocks a common way of hijacking the first visit.",
    fix: hv("strict-transport-security") ? undefined : "Add Strict-Transport-Security: max-age=31536000; includeSubDomains at your CDN or web server.",
  });
  items.push({
    id: "caa", group: "Security", title: "CAA record (who may issue certificates)", status: caa.length ? "pass" : "warn",
    value: caa.length ? cut(caa.map((c) => c.issue ?? c.issuewild).filter(Boolean).join(", "), 60) || `${caa.length} record${caa.length > 1 ? "s" : ""}` : "Missing",
    why: "A CAA record lists the only certificate authorities allowed to issue certificates for your domain, so an attacker can't get one elsewhere.",
    fix: caa.length ? undefined : `Add CAA records on ${apex} for the authorities you use, e.g. amazon.com, pki.goog, digicert.com or letsencrypt.org.`,
  });

  // Performance
  items.push({
    id: "http2", group: "Performance", title: "HTTP/2", status: probe.alpn === "h2" ? "pass" : probe.protocol ? "warn" : "fail",
    value: probe.alpn === "h2" ? "Supported" : probe.protocol ? "Only HTTP/1.1" : "No connection",
    why: "HTTP/2 loads all of a page's files over one connection at the same time, which makes pages noticeably faster.",
    fix: probe.alpn === "h2" ? undefined : "Turn on HTTP/2 at your load balancer or CDN, or put a CDN in front of the site.",
  });
  items.push({
    id: "cdn", group: "Performance", title: "Content delivery network (CDN)", status: cdn ? "pass" : "warn", value: cdn ?? "None detected",
    why: "A CDN serves your site from locations close to each visitor, which cuts load time and absorbs traffic spikes and attacks.",
    fix: cdn ? undefined : "Put a CDN in front of the site: CloudFront on AWS, Azure Front Door, Cloud CDN on Google Cloud, or Cloudflare.",
  });
  if (page) {
    items.push({
      id: "response", group: "Performance", title: "Server response time", status: page.ttfb < 600 ? "pass" : page.ttfb < 1500 ? "warn" : "fail",
      value: `${(page.ttfb / 1000).toFixed(2)} s from our server`,
      why: "How long the server takes to start answering. Slow answers usually mean an undersized server, no caching, or a host far from your visitors.",
      fix: page.ttfb < 600 ? undefined : "Add caching or a CDN, move to a region closer to your visitors, or right-size the server.",
    });
    const enc = hv("content-encoding");
    items.push({
      id: "compression", group: "Performance", title: "Compression", status: /br|gzip|zstd|deflate/i.test(enc) ? "pass" : "warn",
      value: enc || "Not compressed",
      why: "Compressing text files (gzip or Brotli) makes them 60 to 80 percent smaller, so pages load faster on mobile data.",
      fix: /br|gzip|zstd|deflate/i.test(enc) ? undefined : "Turn on gzip or Brotli at your web server or CDN.",
    });
  } else {
    items.push({ id: "response", group: "Performance", title: "Site answers over HTTPS", status: "fail", value: "No answer", why: "We couldn't load the home page over HTTPS, so visitors probably can't either.", fix: "Check that the site is running and that port 443 is open on your firewall or security group." });
  }

  const score = scoreOf(items);
  return {
    ok: true,
    report: {
      kind: "cloud", domain: host, headline: hostName ?? "Host not recognised", score, items,
      sub: `${big3 ? "Running on a major cloud. " : ""}DNS by ${dnsHost}${cdn ? `, served through ${cdn}` : ""}.`,
    },
  };
}

