// Browser-side system details for support. Everything is read locally from the browser;
// nothing is sent anywhere unless the visitor copies it or adds it to a ticket.

export type SystemInfo = {
  os: string;
  browser: string;
  device: string;
  screen: string;
  cores: string;
  memory: string;
  language: string;
  timezone: string;
  localTime: string;
  online: string;
  connection: string;
  cookies: string;
};

type NavigatorExtras = Navigator & {
  deviceMemory?: number;
  connection?: { effectiveType?: string; downlink?: number; rtt?: number };
  userAgentData?: { platform?: string; mobile?: boolean; brands?: { brand: string; version: string }[] };
};

function detectOS(ua: string, platform?: string) {
  if (/Windows NT 10/.test(ua)) return "Windows 10 / 11";
  if (/Windows NT/.test(ua)) return "Windows (older version)";
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS / iPadOS";
  if (/Mac OS X/.test(ua)) return "macOS";
  if (/Android/.test(ua)) return `Android ${ua.match(/Android ([\d.]+)/)?.[1] ?? ""}`.trim();
  if (/CrOS/.test(ua)) return "ChromeOS";
  if (/Linux/.test(ua)) return "Linux";
  return platform || "Unknown";
}

function detectBrowser(ua: string) {
  const rules: [RegExp, string][] = [
    [/Edg\/([\d]+)/, "Microsoft Edge"],
    [/OPR\/([\d]+)/, "Opera"],
    [/SamsungBrowser\/([\d]+)/, "Samsung Internet"],
    [/Firefox\/([\d]+)/, "Firefox"],
    [/Chrome\/([\d]+)/, "Chrome"],
    [/Version\/([\d]+).*Safari/, "Safari"],
  ];
  for (const [re, name] of rules) {
    const m = ua.match(re);
    if (m) return `${name} ${m[1]}`;
  }
  return "Unknown";
}

export function getSystemInfo(): SystemInfo {
  const nav = navigator as NavigatorExtras;
  const ua = nav.userAgent;
  const mobile = nav.userAgentData?.mobile ?? /Mobi|Android|iPhone/.test(ua);
  const tablet = /iPad|Tablet/.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));
  const c = nav.connection;

  return {
    os: detectOS(ua, nav.userAgentData?.platform),
    browser: detectBrowser(ua),
    device: tablet ? "Tablet" : mobile ? "Phone" : "Desktop / laptop",
    screen: `${screen.width} × ${screen.height} (scale ${window.devicePixelRatio})`,
    cores: nav.hardwareConcurrency ? `${nav.hardwareConcurrency} logical cores` : "Not reported",
    memory: nav.deviceMemory ? `About ${nav.deviceMemory} GB` : "Not reported by this browser",
    language: nav.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    localTime: new Date().toLocaleString(),
    online: nav.onLine ? "Online" : "Offline",
    connection: c?.effectiveType
      ? `${c.effectiveType.toUpperCase()}${c.downlink ? `, about ${c.downlink} Mbps` : ""}`
      : "Not reported by this browser",
    cookies: nav.cookieEnabled ? "Enabled" : "Disabled",
  };
}

export const SYSTEM_LABELS: Record<keyof SystemInfo, string> = {
  os: "Operating system",
  browser: "Browser",
  device: "Device type",
  screen: "Screen",
  cores: "Processor",
  memory: "Memory",
  language: "Language",
  timezone: "Time zone",
  localTime: "Local time",
  online: "Network status",
  connection: "Connection",
  cookies: "Cookies",
};

export function formatSystemInfo(info: SystemInfo, latency?: string) {
  const lines = (Object.keys(SYSTEM_LABELS) as (keyof SystemInfo)[]).map((k) => `${SYSTEM_LABELS[k]}: ${info[k]}`);
  if (latency) lines.push(`Response time to Accunet: ${latency}`);
  return lines.join("\n");
}
