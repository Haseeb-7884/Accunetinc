// Remote IT Support settings, shared by the website section and the chatbot.
// PLACEHOLDERS: replace the prices, payment links and app link with the client's real ones.

export const SUPPORT_APP = {
  name: "RustDesk",
  // Download page of the remote support tool the customer installs.
  url: "https://rustdesk.com/",
};

export type Plan = {
  id: string;
  name: string;
  price: string;
  unit: string;
  description: string;
  features: string[];
  /** Payment page, e.g. a Stripe Payment Link or PayPal link. "#contact" until one exists. */
  payUrl: string;
  cta: string;
  featured?: boolean;
};

export const PLANS: Plan[] = [
  {
    id: "single",
    name: "Quick Fix Session",
    price: "$49",
    unit: "per session",
    description: "One remote session for a single problem, up to 60 minutes.",
    features: ["Up to 60 minutes with a technician", "Diagnosis and fix", "Short summary of what we did"],
    payUrl: "#contact",
    cta: "Book a session",
  },
  {
    id: "care",
    name: "Monthly Care Plan",
    price: "$99",
    unit: "per month",
    description: "Ongoing help for a home office or small business.",
    features: ["Up to 5 remote sessions a month", "Priority scheduling", "Monthly health check and updates", "Cancel anytime"],
    payUrl: "#contact",
    cta: "Start the plan",
    featured: true,
  },
  {
    id: "extra",
    name: "Extra Time",
    price: "$35",
    unit: "per 30 minutes",
    description: "For bigger jobs that need more than one session.",
    features: ["Only after you approve it", "Billed in 30-minute blocks", "Same technician continues"],
    payUrl: "#contact",
    cta: "Add more time",
  },
];

export const priceSummary = () =>
  `${PLANS[0].name} ${PLANS[0].price} ${PLANS[0].unit}, ${PLANS[2].name} ${PLANS[2].price} ${PLANS[2].unit}, or the ${PLANS[1].name} at ${PLANS[1].price} ${PLANS[1].unit}`;
