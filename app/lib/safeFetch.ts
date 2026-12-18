import "server-only";
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import zlib from "node:zlib";
import { SITE } from "./site";

// The free IT tools (Website, Email and Cloud checkers) open connections to addresses visitors type.
// Because the server makes the request, it must never reach private or internal
// addresses: every connection (including redirects) is checked at the moment the
// address is resolved, so a DNS trick can't point it somewhere it shouldn't go.

const MAX_BYTES = 2_000_000;
const TIMEOUT = 9000;
const UA = `Mozilla/5.0 (compatible; AccunetSiteCheck/1.0; +${SITE.url}/tools/website-check)`;

function privateV4(ip: string) {
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19))
  );
}

export function isPrivate(ip: string) {
  if (net.isIPv4(ip)) return privateV4(ip);
  const v = ip.toLowerCase();
  const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return privateV4(mapped[1]);
  return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe8") || v.startsWith("fe9") || v.startsWith("fea") || v.startsWith("feb") || v.startsWith("ff") || v.startsWith("64:ff9b") || v.startsWith("2001:db8");
}

/** DNS lookup that refuses private addresses. Used for every connection we open. */
export const safeLookup: net.LookupFunction = (hostname, options, cb) => {
  dns.lookup(hostname, { all: true }, (err, addresses) => {
    if (err) return cb(err, "", 4);
    const list = addresses as dns.LookupAddress[];
    if (!list.length || list.some((a) => isPrivate(a.address))) {
      return cb(Object.assign(new Error("blocked address"), { code: "EBLOCKED" }), "", 4);
    }
    if ((options as dns.LookupOptions).all) return (cb as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, list);
    cb(null, list[0].address, list[0].family);
  });
};

export function allowedUrl(u: URL) {
  if (u.protocol !== "http:" && u.protocol !== "https:") return false;
  if (u.username || u.password) return false;
  if (u.port && u.port !== "80" && u.port !== "443") return false;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) return !isPrivate(host);
  if (!host.includes(".") || /\.(local|localhost|internal|lan|home|corp)$/i.test(host)) return false;
  return true;
}

type Got = { status: number; headers: http.IncomingHttpHeaders; body: string; ttfb: number; bytes: number };

export function request(url: URL, method: "GET" | "HEAD" = "GET", limit = MAX_BYTES, timeout = TIMEOUT): Promise<Got> {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const lib = url.protocol === "https:" ? https : http;
    const req = lib.request(
      url,
      {
        method,
        lookup: safeLookup,
        timeout,
        headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,*/*;q=0.8", "accept-encoding": "gzip, deflate, br", "accept-language": "en" },
      },
      (res) => {
        const ttfb = Date.now() - started;
        const enc = String(res.headers["content-encoding"] ?? "").toLowerCase();
        let stream: NodeJS.ReadableStream = res;
        if (enc.includes("br")) stream = res.pipe(zlib.createBrotliDecompress());
        else if (enc.includes("gzip")) stream = res.pipe(zlib.createGunzip());
        else if (enc.includes("deflate")) stream = res.pipe(zlib.createInflate());
        const chunks: Buffer[] = [];
        let size = 0;
        let bytes = 0;
        res.on("data", (c: Buffer) => { bytes += c.length; });
        // Resolve from the (decompressed) stream, not the raw response: the raw response
        // closes before the decompressor has flushed its last data.
        const done = () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks).toString("utf8"), ttfb, bytes });
        stream.on("data", (c: Buffer) => {
          size += c.length;
          if (size <= limit) chunks.push(c);
          else { done(); res.destroy(); }
        });
        stream.on("end", done);
        stream.on("close", done);
        stream.on("error", done);
        res.on("error", done);
        res.on("aborted", done);
      },
    );
    req.on("timeout", () => req.destroy(Object.assign(new Error("timeout"), { code: "ETIMEDOUT" })));
    req.on("error", reject);
    req.end();
  });
}

/** Follows up to 5 redirects, checking every new address. */
export async function follow(start: URL, method: "GET" | "HEAD" = "GET", limit = MAX_BYTES, timeout = TIMEOUT) {
  let url = start;
  for (let i = 0; i <= 5; i++) {
    if (!allowedUrl(url)) throw Object.assign(new Error("blocked"), { code: "EBLOCKED" });
    const res = await request(url, method, limit, timeout);
    const loc = res.headers.location;
    if (res.status >= 300 && res.status < 400 && loc) {
      url = new URL(loc, url);
      continue;
    }
    return { ...res, url };
  }
  throw Object.assign(new Error("too many redirects"), { code: "EREDIRECTS" });
}

