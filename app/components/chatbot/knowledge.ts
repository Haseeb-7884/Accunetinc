// Rule-based knowledge for the Accunet assistant. No AI service or API key:
// every answer below is written from the website's own content, and a small
// keyword matcher picks the best one for what the visitor typed.

import { PLANS, SUPPORT_APP, priceSummary } from "../remoteSupportConfig";

export type Action = { label: string; href: string };

export type Reply = {
  text: string;
  actions?: Action[];
  suggestions?: string[];
};

type Intent = {
  id: string;
  /** Single words or short phrases. Phrases count double. */
  keywords: string[];
  /** Multiplier for intents that should win when mixed with a topic, e.g. "price of a website". */
  weight?: number;
  reply: Reply;
};

import { ADDRESS, EMAIL, SITE } from "../../lib/site";

const CONTACT: Action = { label: "Contact form", href: "/#contact" };
const EMAIL_US: Action = { label: "Email us", href: `mailto:${EMAIL}` };
const SEE_PLANS: Action = { label: "See plans", href: "/#support-plans" };
const DOWNLOAD_APP: Action = { label: "Download support app", href: SUPPORT_APP.url };

const REMOTE_PRICING: Reply = {
  text: `Remote IT support has simple, upfront prices: ${priceSummary()}. Extra time is only added after you approve it.`,
  actions: [SEE_PLANS],
  suggestions: ["How does remote support work?", "Is remote access safe?"],
};

export const STARTER_SUGGESTIONS = ["What services do you offer?", "Can you fix my computer remotely?", "How do I open a ticket?", "How much does a website cost?", "Where are you located?"];

export const WELCOME: Reply = {
  text: "Hi! I'm the Accunet assistant. I can tell you about our services, how we work, our team, or how to get in touch. What would you like to know?",
  suggestions: STARTER_SUGGESTIONS,
};

export const FALLBACK: Reply = {
  text: `I'm not sure I understood that. I can help with our services, pricing, remote support, support tickets, our free Website, Email and Cloud Hosting checkers, System Check, IT tips, careers and contact details. For anything else, our team is happy to help at ${EMAIL}.`,
  actions: [CONTACT, EMAIL_US],
  suggestions: ["What services do you offer?", "How do you work?", "How can I contact you?"],
};

const intents: Intent[] = [
  {
    id: "greeting",
    keywords: ["hi", "hello", "hey", "salam", "assalam", "good morning", "good afternoon", "good evening", "howdy"],
    reply: {
      text: "Hello! How can I help you today?",
      suggestions: STARTER_SUGGESTIONS,
    },
  },
  {
    id: "thanks",
    keywords: ["thanks", "thank", "thx", "appreciate", "great", "awesome", "perfect", "bye", "goodbye"],
    reply: {
      text: "You're welcome! If you'd like to start a project, just send us a message and we'll reply within one business day.",
      actions: [CONTACT],
    },
  },
  {
    id: "services",
    keywords: ["services", "service", "offer", "provide", "what do you do", "what you do", "help with", "solutions", "capabilities"],
    reply: {
      text: "We offer four main services:\n• Website development\n• Google Workspace & Microsoft 365\n• Cloud computing on AWS, Google Cloud and Azure\n• Remote IT support for computer and software problems\n\nEvery solution is custom-built around your goals. Which one would you like to hear more about?",
      actions: [{ label: "See services", href: "/#services" }],
      suggestions: ["Website development", "Google Workspace & Microsoft 365", "Cloud computing", "Remote IT support"],
    },
  },
  {
    id: "web",
    keywords: ["website", "web", "site", "design", "redesign", "development", "develop", "wordpress", "php", "ecommerce", "e-commerce", "online store", "seo", "search engine", "landing page", "web app", "application"],
    reply: {
      text: "We build brand-new websites and redesign existing ones. Our sites look professional, load quickly and offer the latest functionality. We work in PHP, WordPress, Java and modern JavaScript, and search engine optimization is built in.",
      actions: [{ label: "Get started", href: "/services/website-development" }],
      suggestions: ["How much does a website cost?", "How do you work?"],
    },
  },
  {
    id: "workspace",
    keywords: ["google workspace", "g suite", "gsuite", "gmail", "google docs", "drive", "calendar", "business email", "professional email", "email hosting", "email migration", "migrate email", "move my email", "google apps", "microsoft 365", "office 365", "m365", "o365", "outlook", "exchange", "teams", "onedrive", "sharepoint", "word", "excel"],
    reply: {
      text: "We set up Google Workspace or Microsoft 365 for businesses: professional email on your own domain, shared files and calendars, and Meet or Teams. We handle migration from your current email provider and provide ongoing admin and user support. Not sure which one fits? We'll help you choose.",
      actions: [{ label: "Get started", href: "/services/google-workspace-microsoft-365" }],
      suggestions: ["Cloud computing", "How can I contact you?"],
    },
  },
  {
    id: "cloud",
    keywords: ["cloud", "aws", "amazon", "azure", "google cloud", "gcp", "gc", "devops", "server", "hosting", "migration", "kubernetes", "docker", "infrastructure"],
    reply: {
      text: "We provide custom cloud solutions and ongoing support for your environments on AWS, Google Cloud and Microsoft Azure. That includes cloud migration, DevOps and monitoring. DevOps engineering is one of our strongest skills.",
      actions: [{ label: "Get started", href: "/services/cloud-computing" }],
      suggestions: ["What are your skills?", "How do you work?"],
    },
  },
  {
    id: "pricing",
    weight: 1.5,
    keywords: ["price", "pricing", "cost", "costs", "how much", "quote", "estimate", "budget", "rates", "charge", "fee", "package", "packages", "plan", "plans", "cheap", "affordable"],
    reply: {
      text: `For websites, cloud and other projects we don't sell fixed packages. Each solution is custom, so pricing depends on your goals and scope, and we'll send you a clear estimate. Remote IT support is the exception, with fixed prices starting at ${PLANS[0].price} ${PLANS[0].unit}.`,
      actions: [{ label: "Request a quote", href: "/#contact" }, SEE_PLANS],
    },
  },
  {
    id: "process",
    keywords: ["process", "how do you work", "how you work", "approach", "steps", "methodology", "timeline", "how long", "workflow", "get started", "start a project", "start"],
    reply: {
      text: "We work in four steps:\n1. Discover: we learn your organization's long-term goals.\n2. Plan: we design a custom solution with a clear scope, timeline and budget.\n3. Build: our full-time US team develops and migrates, keeping you informed.\n4. Support: after launch we maintain, optimize and grow it with you.",
      actions: [{ label: "Start a project", href: "/#contact" }],
    },
  },
  {
    id: "about",
    keywords: ["about", "who are you", "company", "accunet", "history", "founded", "since", "background", "team", "experience", "how old", "established"],
    reply: {
      text: "Accunet Inc. is an internet consulting company founded in 2004, with full-time staff in our US office in San Ramon, California. We provide web design, application development, SEO and IT services, and we take on projects from clients committed to building high-end solutions.",
      actions: [{ label: "About us", href: "/#about" }],
      suggestions: ["What are your skills?", "What is your success rate?"],
    },
  },
  {
    id: "skills",
    keywords: ["skills", "technologies", "tech stack", "stack", "java", "jquery", "javascript", "expertise", "languages", "frameworks"],
    reply: {
      text: "Our core skills are DevOps engineering, Java development, PHP & WordPress, and jQuery & JavaScript, alongside Google Workspace, AWS, Google Cloud and Azure.",
      actions: [{ label: "Our skills", href: "/#about" }],
    },
  },
  {
    id: "success",
    keywords: ["success", "success rate", "guarantee", "guaranteed", "reliable", "trust", "reviews", "references", "clients", "portfolio", "track record", "why choose", "why you"],
    reply: {
      text: "We have a 100% project success rate and we guarantee project success. Our valued customers are our biggest reference. If you'd like to discuss past work, our team can share relevant examples.",
      actions: [CONTACT],
    },
  },
  {
    id: "location",
    keywords: ["where", "location", "located", "address", "office", "san ramon", "ramon", "crow canyon", "california", "visit", "map", "directions"],
    reply: {
      text: `Our office is at ${ADDRESS}.`,
      actions: [
        { label: "Open in Maps", href: SITE.mapsUrl },
        { label: "See map", href: "/#contact" },
      ],
    },
  },
  {
    id: "contact",
    keywords: ["contact", "email", "mail", "reach", "talk", "speak", "human", "person", "call you", "phone number", "number", "get in touch", "message", "hours", "office hours", "opening hours", "open", "support"],
    reply: {
      text: `We don't list a phone number or office hours online. The best way to reach us is by email at ${EMAIL}, or through the contact form on this page. We reply within one business day.`,
      actions: [EMAIL_US, CONTACT],
    },
  },
  {
    id: "remote",
    keywords: ["remote", "remote support", "remote access", "remotely", "it support", "tech support", "technical support", "fix my computer", "computer", "laptop", "pc", "repair", "fix", "virus", "malware", "slow", "broken", "error", "errors", "crash", "crashing", "not working", "troubleshoot", "printer", "driver", "install", "outlook", "software", "hacked", "anydesk", "teamviewer", "rustdesk", "screen sharing"],
    reply: {
      text: `Yes! Our technicians can fix most software problems remotely, such as a slow computer, viruses, errors, email setup, printers and software installs. How it works:\n1. Book and pay for a session online.\n2. Download the small ${SUPPORT_APP.name} support app.\n3. Read us your session code. You watch everything and can end the session anytime.\n4. We fix the problem. If it needs more time, we ask you first.`,
      actions: [SEE_PLANS, DOWNLOAD_APP],
      suggestions: ["How much is remote support?", "Is remote access safe?", "What if I need more time?"],
    },
  },
  {
    id: "remote_safety",
    keywords: ["safe", "safety", "secure", "security", "privacy", "private", "consent", "permission", "control", "access my", "my files", "my data", "passwords", "spy", "scam"],
    reply: {
      text: "Yes, it's safe and you stay in control:\n• We only connect when you share your session code.\n• You see everything we do and can disconnect with one click.\n• We only open what's needed for the fix, and never store your files or passwords.\n• Access ends when the session ends.\n• Only the computer's owner, or someone they authorize, can start a session.",
      actions: [{ label: "Read more", href: "/#remote-support" }],
      suggestions: ["How much is remote support?", "How does remote support work?"],
    },
  },
  {
    id: "remote_extra",
    weight: 1.6,
    keywords: ["more time", "extra time", "extend", "additional", "more help", "another session", "longer", "over time", "takes longer", "monthly plan", "care plan", "subscription"],
    reply: {
      text: `No problem. If a job needs more than one session, our technician tells you first. Once you approve, you can add ${PLANS[2].name} at ${PLANS[2].price} ${PLANS[2].unit}. If you need help regularly, the ${PLANS[1].name} (${PLANS[1].price} ${PLANS[1].unit}) includes up to 5 sessions a month with priority scheduling.`,
      actions: [SEE_PLANS],
    },
  },
  {
    id: "helpdesk",
    weight: 1.3,
    keywords: ["ticket", "tickets", "help desk", "helpdesk", "report a problem", "report an issue", "submit", "support request", "open a ticket", "raise a ticket", "issue"],
    reply: {
      text: "You can open a support ticket on our Help Desk page. Pick a category and priority, describe the problem, and you'll get a reference number straight away. You can also attach your system details so we can help faster.",
      actions: [{ label: "Open a ticket", href: "/help-desk" }],
      suggestions: ["Run a system check", "Can you fix my computer remotely?"],
    },
  },
  {
    id: "website-check",
    weight: 1.4,
    keywords: ["website check", "check my website", "check my site", "analyze my website", "analyse my website", "website audit", "site audit", "seo check", "seo audit", "website problems", "website issues", "website score", "website checker", "is my website secure", "website speed"],
    reply: {
      text: "Our free Website Checker reviews your site's security, Google (SEO), speed and mobile basics in about 10 seconds. Each problem comes with a plain-English fix, and the assistant beside it can explain anything. If you'd like us to fix it, send the report to our team in one tap.",
      actions: [{ label: "Check my website", href: "/tools/website-check" }],
    },
  },
  {
    id: "email-check",
    weight: 1.4,
    keywords: ["email check", "check my email", "email setup", "spf", "dkim", "dmarc", "mx record", "mx records", "email going to spam", "emails go to spam", "email spoofing", "email deliverability", "email checker"],
    reply: {
      text: "Our free Email Setup Checker finds who hosts your business email and checks your MX, SPF, DKIM and DMARC records, the settings that keep your email out of spam and stop others sending as you. Each problem comes with a plain-English fix.",
      actions: [{ label: "Check my email setup", href: "/tools/email-check" }],
    },
  },
  {
    id: "cloud-check",
    weight: 1.4,
    keywords: ["cloud check", "hosting check", "check my hosting", "where is my site hosted", "who hosts my website", "ssl expiry", "certificate expiry", "ssl check", "cdn check", "hosting checker", "cloud checker"],
    reply: {
      text: "Our free Cloud Hosting Checker finds where your site is hosted (AWS, Google Cloud, Azure and more) and checks its SSL certificate, HTTPS, HTTP/2, CDN, response time and DNS in about 10 seconds.",
      actions: [{ label: "Check my hosting", href: "/tools/cloud-check" }],
    },
  },
  {
    id: "systemcheck",
    weight: 1.3,
    keywords: ["system check", "check my system", "check my computer", "check my pc", "system", "device info", "my specs", "browser version", "system info", "system details", "diagnostic", "diagnose", "specs", "internet speed", "speed test", "my connection", "latency", "ping", "what browser", "which browser"],
    reply: {
      text: "Our free System Check tool shows your operating system, browser, screen and connection type, and measures your response time to our server. You can copy the report or attach it to a ticket.",
      actions: [{ label: "Run System Check", href: "/tools/system-check" }],
    },
  },
  {
    id: "insights",
    keywords: ["tips", "tip", "guide", "guides", "article", "articles", "blog", "insights", "phishing", "learn", "how to", "news"],
    reply: {
      text: "Our IT Insights section has practical guides, like fixing a slow computer, spotting phishing emails, moving to Google Workspace and choosing between Google Workspace and Microsoft 365.",
      actions: [{ label: "Read IT Insights", href: "/insights" }],
    },
  },
  {
    id: "careers",
    keywords: ["job", "jobs", "career", "careers", "hiring", "hire me", "vacancy", "vacancies", "work for you", "join", "apply", "position", "openings", "internship", "employment"],
    reply: {
      text: "Yes, we're hiring! We're looking for DevOps engineers, Java developers and web specialists. Send us a message with your CV and choose \"Careers\" on the contact form.",
      actions: [{ label: "Apply now", href: "/#contact" }, EMAIL_US],
    },
  },
];

// ---------- matcher ----------

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Edit distance, capped: we only care whether two words are within 1–2 edits. */
function closeEnough(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return false;
  const max = b.length >= 7 ? 2 : 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length] <= max;
}

export function answer(input: string): Reply {
  const text = normalize(input);
  if (!text) return FALLBACK;
  const words = text.split(" ");
  const padded = ` ${text} `;

  let best: Intent | null = null;
  let bestScore = 0;
  const scores: Record<string, number> = {};

  for (const intent of intents) {
    let score = 0;
    for (const kw of intent.keywords) {
      if (kw.includes(" ")) {
        if (padded.includes(` ${kw} `)) score += 2;
      } else if (words.includes(kw)) {
        score += 1;
      } else if (kw.length >= 5 && words.some((w) => w.length >= 4 && closeEnough(w, kw))) {
        score += 0.75; // typo tolerance, e.g. "websit", "pricng"
      }
    }
    score *= intent.weight ?? 1;
    // Greetings and thanks only win when nothing more specific was asked.
    if ((intent.id === "greeting" || intent.id === "thanks") && score > 0) score = Math.min(score, 0.9);
    scores[intent.id] = score;
    if (score > bestScore) {
      bestScore = score;
      best = intent;
    }
  }

  // Remote support questions often mix topics. A specific angle (price, safety)
  // beats the general remote-support answer.
  const remoteTopic = (scores.remote ?? 0) > 0;
  if ((scores.pricing ?? 0) > 0 && (remoteTopic || best?.id === "remote_extra")) return REMOTE_PRICING;
  if ((scores.remote_safety ?? 0) > 0 && (remoteTopic || best?.id === "remote_safety")) {
    return intents.find((i) => i.id === "remote_safety")!.reply;
  }
  return best ? best.reply : FALLBACK;
}

/** Reply written for a topic, used by the guided (tap-to-answer) assistant. */
export const replyFor = (id: string): Reply | undefined => (id === "remote_pricing" ? REMOTE_PRICING : intents.find((i) => i.id === id)?.reply);
