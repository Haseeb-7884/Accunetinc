// Guided assistant: visitors tap options instead of typing.
// Each node is one bot message with its own follow-up choices. Answers reuse the
// website content in knowledge.ts, so there is one place to update the facts.

import { replyFor, type Action } from "./knowledge";
import { PLANS } from "../remoteSupportConfig";

export type Option = { label: string; to: string };
export type Node = { text: string; actions?: Action[]; options: Option[] };

const BOOK: Action = { label: "Book a session", href: "/book" };
const TICKET: Action = { label: "Open a ticket", href: "/help-desk" };

/** Pulls the text and buttons of a knowledge answer. */
const from = (id: string, options: Option[], extra: Action[] = []): Node => {
  const r = replyFor(id);
  return { text: r?.text ?? "", actions: [...(r?.actions ?? []), ...extra], options };
};

const PROJECT = { label: "Start a project", to: "contact" };
const COST = { label: "How much does it cost?", to: "pricing" };

export const NODES: Record<string, Node> = {
  root: {
    text: "Hi! I'm the Accunet assistant. Tap an option below and I'll walk you through it.",
    options: [
      { label: "💻 Fix my computer", to: "remote" },
      { label: "🛠 Our services", to: "services" },
      { label: "🎫 Get help now", to: "help" },
      { label: "💲 Prices & plans", to: "prices" },
      { label: "🛒 IT deals & vendors", to: "deals" },
      { label: "🏢 About Accunet", to: "about" },
      { label: "❓ FAQs", to: "faq" },
      { label: "✉️ Talk to a person", to: "contact" },
    ],
  },

  // Services
  services: from("services", [
    { label: "Websites", to: "web" },
    { label: "Google Workspace & Microsoft 365", to: "workspace" },
    { label: "Cloud computing", to: "cloud" },
    { label: "Remote IT support", to: "remote" },
    { label: "How you work", to: "process" },
  ]),
  web: from("web", [{ label: "Check my website", to: "webcheck" }, COST, PROJECT]),
  webcheck: from("website-check", [{ label: "Websites", to: "web" }, PROJECT]),
  workspace: from("workspace", [COST, { label: "Migration checklist", to: "insights" }, PROJECT]),
  cloud: from("cloud", [COST, { label: "Your skills", to: "skills" }, PROJECT]),
  process: from("process", [{ label: "Success rate", to: "success" }, COST, PROJECT]),

  // Remote support
  remote: from("remote", [
    { label: "Is it safe?", to: "remote_safety" },
    { label: "How much is it?", to: "remote_pricing" },
    { label: "What if it takes longer?", to: "remote_extra" },
    { label: "Book a session", to: "book" },
  ]),
  remote_safety: from("remote_safety", [{ label: "How much is it?", to: "remote_pricing" }, { label: "Book a session", to: "book" }]),
  remote_pricing: from("remote_pricing", [{ label: "Is it safe?", to: "remote_safety" }, { label: "Book a session", to: "book" }]),
  remote_extra: from("remote_extra", [{ label: "Book a session", to: "book" }, { label: "See all prices", to: "remote_pricing" }]),
  book: {
    text: `Great! Pick a plan on the booking page: ${PLANS.map((p) => `${p.name} (${p.price} ${p.unit})`).join(", ")}. Choose a date and time there, then pay by PayPal or any card, right away or after we confirm.`,
    actions: [BOOK],
    options: [{ label: "Is it safe?", to: "remote_safety" }, { label: "Open a ticket instead", to: "helpdesk" }],
  },

  // Help
  help: {
    text: "How would you like to get help?",
    options: [
      { label: "Open a support ticket", to: "helpdesk" },
      { label: "Fix it remotely now", to: "remote" },
      { label: "Check my system", to: "systemcheck" },
      { label: "Check my website", to: "webcheck" },
      { label: "Try a quick fix myself", to: "insights" },
    ],
  },
  helpdesk: from("helpdesk", [{ label: "Check my system first", to: "systemcheck" }, { label: "Fix it remotely", to: "remote" }]),
  systemcheck: from("systemcheck", [{ label: "Open a ticket", to: "helpdesk" }, { label: "Fix it remotely", to: "remote" }]),
  insights: from("insights", [{ label: "Open a ticket", to: "helpdesk" }, { label: "Fix it remotely", to: "remote" }]),

  // Prices
  prices: {
    text: "Which prices would you like to see?",
    options: [
      { label: "Remote IT support", to: "remote_pricing" },
      { label: "Websites & projects", to: "pricing" },
    ],
  },
  pricing: from("pricing", [PROJECT, { label: "Remote support prices", to: "remote_pricing" }]),

  // Deals & vendors
  deals: {
    text: "We recommend software, hardware and IT services from vetted vendor partners. You buy directly from the vendor through our link, at no extra cost to you.",
    actions: [{ label: "Browse deals", href: "/deals" }],
    options: [
      { label: "How do your links work?", to: "affiliate" },
      { label: "I'm a vendor", to: "vendor" },
    ],
  },
  affiliate: {
    text: "When you click \"View deal\", we note the click and send you to the vendor's own page. If you buy, the vendor pays Accunet a small commission. Your price stays the same, and we only list products we'd recommend to our own clients.",
    actions: [{ label: "Browse deals", href: "/deals" }],
    options: [{ label: "I'm a vendor", to: "vendor" }],
  },
  vendor: {
    text: "Vendors can list their products with us:\n1. Apply on the Partners page.\n2. Once approved, you get a vendor dashboard.\n3. Add products with photos and your product links.\n4. We share them through tracked links, and you pay commission only on real sales.",
    actions: [{ label: "Apply as a vendor", href: "/partners" }, { label: "Partner login", href: "/login" }],
    options: [{ label: "How do your links work?", to: "affiliate" }],
  },

  faq: {
    text: "Our FAQ page answers the most common questions in five topics: general, services, remote IT support, IT deals, and vendors. Pick a topic to jump straight to it.",
    actions: [
      { label: "All FAQs", href: "/faq" },
      { label: "Remote support FAQs", href: "/faq#remote-support" },
      { label: "Deals FAQs", href: "/faq#deals" },
      { label: "Vendor FAQs", href: "/faq#vendors" },
    ],
    options: [
      { label: "Is remote support safe?", to: "remote_safety" },
      { label: "How do your links work?", to: "affiliate" },
      { label: "Talk to a person", to: "contact" },
    ],
  },

  // About
  about: from("about", [
    { label: "Your skills", to: "skills" },
    { label: "Success rate", to: "success" },
    { label: "Where are you?", to: "location" },
    { label: "Are you hiring?", to: "careers" },
  ]),
  skills: from("skills", [{ label: "Our services", to: "services" }, PROJECT]),
  success: from("success", [{ label: "How you work", to: "process" }, PROJECT]),
  location: from("location", [{ label: "Talk to a person", to: "contact" }]),
  careers: from("careers", [{ label: "Your skills", to: "skills" }]),

  // Contact
  contact: from("contact", [{ label: "Where are you?", to: "location" }, { label: "Open a ticket", to: "helpdesk" }], [TICKET]),
};

// Guard: drop duplicate buttons (e.g. a knowledge answer that already links to the contact form).
for (const n of Object.values(NODES)) {
  n.actions = n.actions?.filter((a, i, all) => all.findIndex((b) => b.href === a.href) === i);
}
