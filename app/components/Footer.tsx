import Link from "next/link";
import { AcceptsPayPal } from "./paypal/PayPalLogo";
import Logo from "./Logo";
import { ADDRESS, EMAIL } from "../lib/site";

const columns = [
  {
    title: "Services",
    links: [
      { href: "/services/website-development", label: "Website Development" },
      { href: "/services/google-workspace-microsoft-365", label: "Google Workspace & Microsoft 365" },
      { href: "/services/cloud-computing", label: "Cloud Computing" },
      { href: "/#remote-support", label: "Remote IT Support" },
    ],
  },
  {
    title: "IT Tools",
    links: [
      { href: "/help-desk", label: "Help Desk" },
      { href: "/#remote-support", label: "Remote Support" },
      { href: "/tools/website-check", label: "Website Checker" },
      { href: "/tools/email-check", label: "Email Setup Checker" },
      { href: "/tools/cloud-check", label: "Cloud Hosting Checker" },
      { href: "/tools/system-check", label: "System Check" },
      { href: "/insights", label: "IT Insights" },
      { href: "/deals", label: "IT Deals" },
      { href: "/faq", label: "FAQs" },
      { href: "/track", label: "Track my request" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-brand-950 text-white/65">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-5 lg:px-8">
        <div className="sm:col-span-2">
          <Link href="/" aria-label="Accunet Inc. home"><Logo /></Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed">
            Internet consulting since 2004: web development, Google Workspace & Microsoft 365, cloud computing and remote IT support for
            businesses that want technology built around their goals.
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">{col.title}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {col.links.map((l) => (
                <li key={l.label}><Link href={l.href} className="hover:text-gold-400">{l.label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Get in touch</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>{ADDRESS}</li>
            <li><a href={`mailto:${EMAIL}`} className="hover:text-gold-400">{EMAIL}</a></li>
            <li><Link href="/#careers" className="hover:text-gold-400">Careers</Link></li>
            <li><Link href="/partners" className="hover:text-gold-400">Become a vendor</Link></li>
            <li><Link href="/login" className="hover:text-gold-400">Partner login</Link></li>
            <li><Link href="/#contact" className="hover:text-gold-400">Contact</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs sm:flex-row sm:px-6 lg:px-8">
          <p>© 2004 Accunet Inc. All rights reserved.</p>
          <AcceptsPayPal light text="Services can be paid by PayPal or any major card" />
        </div>
      </div>
    </footer>
  );
}
