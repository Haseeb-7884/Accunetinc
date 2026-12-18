// Single source of truth for company details, used by the page, SEO files and chatbot.

export const SITE = {
  name: "Accunet Inc.",
  // Set NEXT_PUBLIC_SITE_URL in Vercel to the final domain (e.g. https://accunetinc.net).
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://accunetinc.vercel.app").replace(/\/$/, ""),
  title: "Accunet Inc. | Web Development, Microsoft 365 & IT Support",
  description:
    "San Ramon, CA IT consulting since 2004: web development, Google Workspace and Microsoft 365, cloud computing and remote IT support for businesses.",
  email: "info@accunetinc.net",
  address: {
    street: "2010 Crow Canyon Place, Ste 100",
    city: "San Ramon",
    region: "CA",
    postalCode: "94583",
    country: "US",
  },
  // The company's own Google Maps listing.
  mapsUrl: "https://maps.app.goo.gl/5EJAn43MTcXBBm8w9",
  foundingYear: "2004",
} as const;

export const ADDRESS = `${SITE.address.street}, ${SITE.address.city}, ${SITE.address.region} ${SITE.address.postalCode}`;
export const EMAIL = SITE.email;
