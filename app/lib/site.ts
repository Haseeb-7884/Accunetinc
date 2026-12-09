// Single source of truth for company details, used by the page, SEO files and chatbot.

export const SITE = {
  name: "Accunet Inc.",
  // Set NEXT_PUBLIC_SITE_URL in Vercel to the final domain (e.g. https://accunetinc.net).
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://accunetinc.vercel.app").replace(/\/$/, ""),
  title: "Accunet Inc. | Web Development, Google Workspace, Cloud, VoIP & Remote IT Support",
  description:
    "Accunet Inc. is a Fremont, CA internet consulting company founded in 2001. Custom web development, Google Workspace, cloud computing on AWS, Google Cloud and Azure, VoIP telephony and remote IT support.",
  email: "info@accunetinc.net",
  address: {
    street: "39270 Paseo Padre Pkwy",
    city: "Fremont",
    region: "CA",
    postalCode: "94538",
    country: "US",
  },
  foundingYear: "2001",
} as const;

export const ADDRESS = `${SITE.address.street}, ${SITE.address.city}, ${SITE.address.region} ${SITE.address.postalCode}`;
export const EMAIL = SITE.email;
