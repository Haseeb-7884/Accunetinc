// Shared by the Email Setup Checker and the Cloud Hosting Checker (server actions)
// and the report they show in the browser. Every explanation and fix is written by
// us in the server action, so results only ever repeat reviewed text.

export type ToolKind = "email" | "cloud";
export type ToolStatus = "pass" | "warn" | "fail" | "info";

export type ToolItem = {
  id: string;
  group: string;
  status: ToolStatus;
  title: string;
  /** What we found, e.g. "v=spf1 include:_spf.google.com ~all". */
  value?: string;
  /** Why it matters, in plain words. */
  why: string;
  /** How to fix it (left out when it passes). */
  fix?: string;
};

export type ToolReport = {
  kind: ToolKind;
  domain: string;
  /** The main finding, e.g. "Google Workspace" or "Amazon Web Services". */
  headline: string;
  /** One line under the headline. */
  sub: string;
  score: number;
  items: ToolItem[];
  /** Email checker only: the full address the visitor typed, if they typed one. */
  address?: string;
};

export type ToolResult = { ok: true; report: ToolReport } | { ok: false; error: string };

export const TOOL_INFO: Record<ToolKind, { name: string; tab: string; short: string; button: string; placeholder: string; label: string; blurb: string; path: string }> = {
  email: {
    name: "Email Setup Checker",
    tab: "Check my email setup",
    short: "Email",
    button: "Check email",
    placeholder: "yourbusiness.com or you@yourbusiness.com",
    label: "Your email domain",
    blurb: "Checks your domain's email setup: finds your provider and checks MX, SPF, DKIM and DMARC, the records that keep your email out of spam and stop others sending as you.",
    path: "/tools/email-check",
  },
  cloud: {
    name: "Cloud Hosting Checker",
    tab: "Check my hosting",
    short: "Hosting",
    button: "Check hosting",
    placeholder: "yourbusiness.com",
    label: "Your website or app address",
    blurb: "Finds where your site is hosted (AWS, Google Cloud, Azure and more) and checks its certificate, HTTPS, HTTP/2, CDN, speed and DNS.",
    path: "/tools/cloud-check",
  },
};

/** Which mini tool a service guide uses (the website guide has its own analyzer). */
export const TOOL_FOR_GUIDE: Record<string, ToolKind | undefined> = { productivity: "email", cloud: "cloud" };

/** Plain-text summary attached to a request when the visitor asks us to fix the problems. */
export function toolSummary(r: ToolReport) {
  const bad = r.items.filter((i) => i.status === "fail" || i.status === "warn");
  return [
    `${TOOL_INFO[r.kind].name} for ${r.domain}: ${r.score}/100 (${r.headline})`,
    ...bad.map((i) => `- ${i.status === "fail" ? "Fix" : "Improve"}: ${i.title}${i.value ? ` (${i.value})` : ""}`),
  ].join("\n");
}
