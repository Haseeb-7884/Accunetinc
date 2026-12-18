// Frequently asked questions: used by the /faq page, the home page FAQ section,
// the Google FAQ data and the chatbot. Edit the answers here only.

import { SITE, ADDRESS } from "./site";
import { PLANS, SUPPORT_APP } from "../components/remoteSupportConfig";

export type Faq = { q: string; a: string; home?: boolean };
export type FaqGroup = { id: string; title: string; text: string; items: Faq[] };

const [session, care, extra] = PLANS;

export const FAQ_GROUPS: FaqGroup[] = [
  {
    id: "general",
    title: "General",
    text: "Who we are and how we work.",
    items: [
      {
        q: "Who is Accunet Inc.?",
        a: `Accunet Inc. is an internet consulting company in ${SITE.address.city}, California, founded in ${SITE.foundingYear}. We build websites, set up Google Workspace, run cloud systems, set up Microsoft 365 and fix computers remotely for businesses of every size.`,
        home: true,
      },
      {
        q: "Where are you located, and do you work with clients outside California?",
        a: `Our office is at ${ADDRESS}. Most of our work is done remotely, so we help clients across the United States and abroad.`,
      },
      {
        q: "Do you sell fixed packages?",
        a: "No. Every project is custom. We start by understanding your goals and budget, then recommend only what you need, so you don't pay for features you won't use.",
      },
      {
        q: "How do I check the status of my booking or ticket?",
        a: "Click Track request at the top of any page and enter your booking number from your confirmation. You'll see the current status and every note from our team.",
      },
      {
        q: "How can I pay for your services?",
        a: "We accept PayPal, and any major debit or credit card through PayPal's secure checkout, so you don't need a PayPal account. Remote support bookings can be paid right away for priority scheduling, or later once we confirm your time. Project work is paid once you approve the quote.",
      },
      {
        q: "How do I get a quote?",
        a: "Send us a message from the contact form or email us with a short description of what you need. We reply with questions or a quote, usually within one business day.",
        home: true,
      },
      {
        q: "How can I contact you?",
        a: `Email ${SITE.email}, use the contact form on our home page, or open a ticket on the Help Desk.`,
      },
    ],
  },
  {
    id: "services",
    title: "Services",
    text: "Websites, Google Workspace & Microsoft 365, and cloud.",
    items: [
      {
        q: "What services do you offer?",
        a: "Website design and development, Google Workspace and Microsoft 365 setup and migration, cloud computing on AWS, Google Cloud and Azure, and remote IT support.",
        home: true,
      },
      {
        q: "How long does a new website take?",
        a: "A typical business website takes 3 to 6 weeks from the first call to launch. Larger builds with custom features take longer. We agree on a timeline before we start.",
      },
      {
        q: "Can you move our email to Google Workspace without losing anything?",
        a: "Yes. We move email, contacts and calendars, set up your domain and users, and switch over at a quiet time so your team keeps working.",
      },
      {
        q: "Do you work with Microsoft 365 as well as Google Workspace?",
        a: "Yes. We set up, migrate and support both. If you're not sure which fits your team, our Google Workspace & Microsoft 365 page has a short onboarding form and an assistant that answers common questions.",
      },
    ],
  },
  {
    id: "remote-support",
    title: "Remote IT support",
    text: "Fixing your computer from a distance.",
    items: [
      {
        q: "How does remote support work?",
        a: `Book a session online, download the small ${SUPPORT_APP.name} support app, and read your session code to our technician. You watch everything on screen while we fix the problem.`,
        home: true,
      },
      {
        q: "Is it safe to let you access my computer?",
        a: "Yes. Only you can start a session, you see everything we do, and you can disconnect at any time. We never store your files or passwords, and nothing stays open after the session ends.",
        home: true,
      },
      {
        q: "How much does remote support cost?",
        a: `${session.name}: ${session.price} ${session.unit}. ${care.name}: ${care.price} ${care.unit}. ${extra.name}: ${extra.price} ${extra.unit}.`,
      },
      {
        q: "What happens if the problem needs more time?",
        a: `We stop and ask you first. Extra time is ${extra.price} ${extra.unit}, and we only continue once you approve it.`,
      },
      {
        q: "What problems can you fix remotely?",
        a: "Slow computers, viruses and pop-ups, error messages, email and Office problems, printer setup, software installs and updates. Hardware faults, like a broken screen, need a repair shop.",
      },
    ],
  },
  {
    id: "deals",
    title: "IT deals & shopping",
    text: "How our recommended products work.",
    items: [
      {
        q: "Do I buy products from Accunet?",
        a: "No. When you click a deal, we send you to the vendor's own website and you buy from them. The vendor handles payment, delivery, returns and warranty.",
        home: true,
      },
      {
        q: "Do I pay more for buying through your link?",
        a: "No, the price is exactly the same. The vendor pays Accunet a small commission for the referral, which helps keep our advice free.",
      },
      {
        q: "How do you choose the products you list?",
        a: "We only list products from approved vendors, and every product is reviewed by our team before it goes live. We recommend what we would use for our own clients.",
      },
      {
        q: "Who do I contact about an order?",
        a: "Contact the vendor you bought from, since they handle the order. If you're stuck, open a Help Desk ticket and we'll help you reach them.",
      },
    ],
  },
  {
    id: "vendors",
    title: "Vendors & partners",
    text: "Listing your products with Accunet.",
    items: [
      {
        q: "How do I become a vendor partner?",
        a: "Apply on our Partners page. We review every application, and once approved you get a vendor dashboard and a sign-in link by email.",
      },
      {
        q: "When do my products go live?",
        a: "Only after your vendor account is approved and our team reviews each product. Edited products go back for a quick review before they show again.",
      },
      {
        q: "How is commission calculated?",
        a: "You pay a percentage of each sale that comes from an Accunet link. The rate is agreed when you're approved and can differ per product. You only pay on real sales.",
      },
      {
        q: "How are sales tracked?",
        a: "Every click on your product gets a click ID that we pass to your site. Report the sale from your dashboard, or send it automatically with your private postback link.",
      },
    ],
  },
];

export const ALL_FAQS = FAQ_GROUPS.flatMap((g) => g.items);
export const HOME_FAQS = ALL_FAQS.filter((f) => f.home);

/** Google "FAQPage" structured data. */
export const faqJsonLd = (items: Faq[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});
