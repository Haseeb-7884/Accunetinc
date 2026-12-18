// Shared by the Website Checker (server action) and the service assistant (browser).
//
// Every check has a plain-English explanation and a fix written here, so the assistant
// only ever repeats reviewed text. No AI service or API key is involved.

export type CheckStatus = "pass" | "warn" | "fail";
export type CheckCategory = "Security" | "Search (SEO)" | "Speed" | "Mobile & accessibility";

export type CheckItem = { id: CheckId; status: CheckStatus; value?: string };

export type SiteReport = {
  url: string;
  finalUrl: string;
  status: number;
  ms: number;
  sizeKb: number;
  score: number;
  items: CheckItem[];
};

export type CheckResult = { ok: true; report: SiteReport } | { ok: false; error: string };

type Info = {
  category: CheckCategory;
  /** Short name shown in the report. */
  title: string;
  /** What we look at, shown when it passes. */
  good: string;
  /** Why it matters, in plain words. */
  why: string;
  /** How to fix it. */
  fix: string;
  /** Words a visitor might type when asking the assistant about it. */
  keywords: string[];
};

export const CHECKS = {
  https: {
    category: "Security",
    title: "Secure connection (HTTPS)",
    good: "The site loads over HTTPS.",
    why: "Without HTTPS, anything visitors type (forms, logins) can be read on the way. Browsers show a \"Not secure\" warning and Google ranks the site lower.",
    fix: "Install a free SSL certificate (most hosts offer Let's Encrypt in one click) and make the site load on https://.",
    keywords: ["https", "ssl", "certificate", "not secure", "secure connection", "tls", "padlock"],
  },
  "http-redirect": {
    category: "Security",
    title: "HTTP sends visitors to HTTPS",
    good: "Visitors who type http:// are moved to the secure version.",
    why: "If the http:// address still works on its own, people and old links can land on the insecure version of your site.",
    fix: "Add a permanent (301) redirect from http:// to https:// in your host's settings or your .htaccess / server config.",
    keywords: ["redirect", "http to https", "301", "force https"],
  },
  hsts: {
    category: "Security",
    title: "HSTS header",
    good: "Browsers are told to always use HTTPS.",
    why: "HSTS tells browsers to only ever use the secure version of your site, which blocks a common way of hijacking the first visit.",
    fix: "Add the header Strict-Transport-Security: max-age=31536000; includeSubDomains once HTTPS works everywhere on the site.",
    keywords: ["hsts", "strict transport", "strict-transport-security"],
  },
  csp: {
    category: "Security",
    title: "Content Security Policy",
    good: "A Content Security Policy is set.",
    why: "A Content Security Policy limits which scripts can run on your pages. If an attacker manages to inject code, the browser refuses to run it.",
    fix: "Add a Content-Security-Policy header listing the sources your site really uses. Start in report-only mode so nothing breaks, then switch it on.",
    keywords: ["csp", "content security policy", "content-security-policy", "xss", "script injection"],
  },
  nosniff: {
    category: "Security",
    title: "File-type protection",
    good: "X-Content-Type-Options is set to nosniff.",
    why: "Without it, some browsers guess a file's type, which can let an uploaded file run as a script.",
    fix: "Add the header X-Content-Type-Options: nosniff. It's one line and has no side effects.",
    keywords: ["nosniff", "x-content-type-options", "mime", "content type"],
  },
  clickjacking: {
    category: "Security",
    title: "Clickjacking protection",
    good: "Other sites can't show your pages inside a hidden frame.",
    why: "Without it, another site can load your pages in an invisible frame and trick visitors into clicking buttons on your site.",
    fix: "Add X-Frame-Options: SAMEORIGIN, or frame-ancestors 'self' in your Content Security Policy.",
    keywords: ["clickjacking", "x-frame-options", "frame", "iframe", "frame-ancestors"],
  },
  referrer: {
    category: "Security",
    title: "Referrer policy",
    good: "A referrer policy is set.",
    why: "It controls how much of your page addresses is shared with other sites when visitors click a link, which can leak private URLs.",
    fix: "Add the header Referrer-Policy: strict-origin-when-cross-origin.",
    keywords: ["referrer", "referer", "referrer-policy"],
  },
  "server-leak": {
    category: "Security",
    title: "Software versions hidden",
    good: "The server doesn't announce its software versions.",
    why: "Headers like X-Powered-By or a server version tell attackers exactly which software you run, so they can look up its known weaknesses.",
    fix: "Turn off the X-Powered-By header and hide the version number in the Server header (for example expose_php = Off in PHP, server_tokens off in nginx).",
    keywords: ["x-powered-by", "server header", "version", "powered by", "server version"],
  },
  "mixed-content": {
    category: "Security",
    title: "No insecure files on a secure page",
    good: "All files load over HTTPS.",
    why: "A secure page that loads images or scripts over http:// is \"mixed content\". Browsers block some of it, so parts of the page can break, and the padlock may disappear.",
    fix: "Change the http:// links for images, scripts and styles to https:// (or to relative links). A search-and-replace in the database fixes most WordPress sites.",
    keywords: ["mixed content", "insecure content", "http images", "padlock missing"],
  },
  title: {
    category: "Search (SEO)",
    title: "Page title",
    good: "The page has a clear title of a good length.",
    why: "The title is the blue link people see on Google and the name on the browser tab. Missing or very long titles hurt clicks and rankings.",
    fix: "Write a unique title of about 30–60 characters with your main service and your business name, for example \"Plumber in San Ramon | Smith Plumbing\".",
    keywords: ["title", "page title", "title tag", "seo title"],
  },
  description: {
    category: "Search (SEO)",
    title: "Meta description",
    good: "The page has a description of a good length.",
    why: "The description is the short text under your link on Google. A good one gets more people to click. Without it, Google picks random text from the page.",
    fix: "Add a meta description of about 70–160 characters that says what you offer and why someone should click.",
    keywords: ["meta description", "description", "snippet", "google text"],
  },
  h1: {
    category: "Search (SEO)",
    title: "One main heading (H1)",
    good: "The page has exactly one main heading.",
    why: "The main heading tells search engines and screen readers what the page is about. None, or several, makes that unclear.",
    fix: "Give each page exactly one H1 heading that describes the page, and use H2/H3 for the sections below it.",
    keywords: ["h1", "heading", "headings", "main heading"],
  },
  canonical: {
    category: "Search (SEO)",
    title: "Canonical link",
    good: "The page says which address is the main one.",
    why: "The same page often works on several addresses (with www, without, with tracking codes). A canonical link tells Google which one to rank, so they don't compete.",
    fix: "Add <link rel=\"canonical\" href=\"https://yoursite.com/page\"> to each page. SEO plugins such as Yoast do this for you.",
    keywords: ["canonical", "duplicate", "duplicate content", "rel canonical"],
  },
  noindex: {
    category: "Search (SEO)",
    title: "Visible to search engines",
    good: "Search engines are allowed to list this page.",
    why: "This page tells search engines not to list it (noindex), so it won't appear on Google at all. That's often left on by mistake after a site launch.",
    fix: "Remove the noindex robots tag or header. In WordPress, untick Settings → Reading → \"Discourage search engines\".",
    keywords: ["noindex", "not on google", "not showing on google", "indexed", "index", "search engines"],
  },
  robots: {
    category: "Search (SEO)",
    title: "robots.txt file",
    good: "A robots.txt file was found.",
    why: "robots.txt tells search engines what they may crawl and where your sitemap is. Without it they still crawl, but with less guidance.",
    fix: "Add a robots.txt file at the root of the site that allows crawling and lists your sitemap address.",
    keywords: ["robots", "robots.txt", "crawl", "crawler"],
  },
  sitemap: {
    category: "Search (SEO)",
    title: "XML sitemap",
    good: "An XML sitemap was found.",
    why: "A sitemap lists all your pages so Google finds new and updated ones faster.",
    fix: "Create a sitemap (WordPress SEO plugins do it automatically), list it in robots.txt, and submit it in Google Search Console.",
    keywords: ["sitemap", "xml sitemap", "search console"],
  },
  social: {
    category: "Search (SEO)",
    title: "Social sharing preview",
    good: "The page has a title and image for social sharing.",
    why: "When someone shares your link on LinkedIn, Facebook or WhatsApp, these tags decide the title and picture shown. Without them the preview looks empty.",
    fix: "Add Open Graph tags: og:title, og:description and og:image (an image of about 1200×630 pixels).",
    keywords: ["open graph", "og", "og:image", "social", "share", "sharing", "preview", "facebook", "linkedin", "whatsapp"],
  },
  schema: {
    category: "Search (SEO)",
    title: "Structured data",
    good: "The page has structured data for search engines.",
    why: "Structured data tells Google facts like your business name, address and opening hours, which can show as richer results.",
    fix: "Add JSON-LD structured data, for example a LocalBusiness or Organization block with your name, address, phone and logo.",
    keywords: ["structured data", "schema", "json-ld", "rich results", "rich snippet"],
  },
  response: {
    category: "Speed",
    title: "Server response time",
    good: "The server answers quickly.",
    why: "This is how long the server takes to start sending the page. A slow server makes every page feel slow, and visitors leave.",
    fix: "Turn on page caching, use a faster or nearer host, and update or remove slow plugins. A CDN such as Cloudflare also helps.",
    keywords: ["response time", "server", "slow server", "ttfb", "hosting", "slow", "speed", "loading", "fast"],
  },
  "page-size": {
    category: "Speed",
    title: "Page size",
    good: "The HTML page is a reasonable size.",
    why: "A very large HTML page takes longer to download, especially on phones and slow connections.",
    fix: "Remove unused page-builder code and inline styles, and load long content (such as big lists) in smaller parts.",
    keywords: ["page size", "heavy", "large page", "size", "weight"],
  },
  compression: {
    category: "Speed",
    title: "Compression",
    good: "The page is sent compressed.",
    why: "Compression (gzip or Brotli) shrinks pages by around 70% before they're sent, so they load much faster.",
    fix: "Turn on gzip or Brotli compression in your hosting control panel, server config, or a CDN such as Cloudflare.",
    keywords: ["compression", "gzip", "brotli", "compress"],
  },
  "blocking-scripts": {
    category: "Speed",
    title: "Scripts that block the page",
    good: "Few or no scripts hold up the page from showing.",
    why: "Scripts at the top of the page without async or defer stop the browser from showing anything until they've downloaded and run.",
    fix: "Add defer (or async) to script tags, or move them to the end of the page. Remove plugins and trackers you don't use.",
    keywords: ["blocking", "render blocking", "scripts", "javascript", "defer", "async"],
  },
  "lazy-images": {
    category: "Speed",
    title: "Images load when needed",
    good: "Images lower on the page wait until they're needed.",
    why: "Without lazy loading, every image downloads at once, even ones far down the page that the visitor may never see.",
    fix: "Add loading=\"lazy\" to images below the first screen. WordPress does this automatically since version 5.5. Also compress images and use WebP.",
    keywords: ["lazy", "lazy loading", "images", "image", "pictures", "photos", "webp"],
  },
  viewport: {
    category: "Mobile & accessibility",
    title: "Works on phones",
    good: "The page is set up for phone screens.",
    why: "Without the viewport tag, phones show a tiny zoomed-out desktop page. Google ranks sites that don't work on phones lower.",
    fix: "Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"> and make sure the design is responsive.",
    keywords: ["mobile", "phone", "viewport", "responsive", "mobile friendly", "tablet"],
  },
  alt: {
    category: "Mobile & accessibility",
    title: "Image descriptions (alt text)",
    good: "Images have descriptions.",
    why: "Alt text describes an image for blind visitors using screen readers, and helps Google understand your images.",
    fix: "Add a short alt description to each meaningful image (for decorative images, use an empty alt=\"\").",
    keywords: ["alt", "alt text", "accessibility", "screen reader", "image description", "blind"],
  },
  lang: {
    category: "Mobile & accessibility",
    title: "Page language",
    good: "The page says which language it's in.",
    why: "Screen readers use the language setting to pronounce words correctly, and browsers use it to offer translation.",
    fix: "Add the language to the opening html tag, for example <html lang=\"en\">.",
    keywords: ["lang", "language", "translation"],
  },
  favicon: {
    category: "Mobile & accessibility",
    title: "Site icon (favicon)",
    good: "The site has an icon for tabs and bookmarks.",
    why: "The small icon in browser tabs, bookmarks and Google's mobile results makes your site easy to recognise.",
    fix: "Add a square icon (at least 48×48 pixels) and link it with <link rel=\"icon\" href=\"/favicon.ico\">.",
    keywords: ["favicon", "icon", "tab icon", "bookmark"],
  },
} satisfies Record<string, Info>;

export type CheckId = keyof typeof CHECKS;

export const CATEGORIES: CheckCategory[] = ["Security", "Search (SEO)", "Speed", "Mobile & accessibility"];

export const grade = (score: number) =>
  score >= 90 ? { label: "Excellent", cls: "text-green-600", ring: "#16a34a" }
  : score >= 75 ? { label: "Good", cls: "text-green-600", ring: "#16a34a" }
  : score >= 55 ? { label: "Needs work", cls: "text-amber-600", ring: "#d97706" }
  : { label: "Poor", cls: "text-red-600", ring: "#dc2626" };

/** Problems first: failures, then warnings, keeping the category order. */
export function problems(report: SiteReport) {
  const rank = { fail: 0, warn: 1, pass: 2 } as const;
  return report.items.filter((i) => i.status !== "pass").sort((a, b) => rank[a.status] - rank[b.status]);
}

/** Plain-text summary attached to an onboarding request. */
export function reportSummary(report: SiteReport) {
  const list = problems(report);
  return [
    `Website check of ${report.finalUrl}: score ${report.score}/100 (${grade(report.score).label}).`,
    list.length ? "Issues found:" : "No issues found.",
    ...list.map((i) => `- [${i.status === "fail" ? "Fix" : "Improve"}] ${CHECKS[i.id].title}${i.value ? ` (${i.value})` : ""}`),
  ].join("\n");
}
