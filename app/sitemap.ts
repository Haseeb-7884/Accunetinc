import type { MetadataRoute } from "next";
import { SITE } from "./lib/site";
import { ARTICLES } from "./lib/insights";
import { getServices } from "./lib/services";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const services = await getServices();
  return [
    { url: SITE.url, changeFrequency: "monthly", priority: 1 },
    ...services.map((s) => ({ url: `${SITE.url}/services/${s.slug}`, changeFrequency: "monthly" as const, priority: 0.9 })),
    { url: `${SITE.url}/help-desk`, changeFrequency: "yearly", priority: 0.8 },
    { url: `${SITE.url}/tools/website-check`, changeFrequency: "yearly", priority: 0.8 },
    { url: `${SITE.url}/tools/email-check`, changeFrequency: "yearly", priority: 0.8 },
    { url: `${SITE.url}/tools/cloud-check`, changeFrequency: "yearly", priority: 0.8 },
    { url: `${SITE.url}/tools/system-check`, changeFrequency: "yearly", priority: 0.7 },
    { url: `${SITE.url}/insights`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE.url}/deals`, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE.url}/faq`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE.url}/partners`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE.url}/book`, changeFrequency: "yearly", priority: 0.6 },
    ...ARTICLES.map((a) => ({ url: `${SITE.url}/insights/${a.slug}`, lastModified: a.date, changeFrequency: "yearly" as const, priority: 0.6 })),
  ];
}
