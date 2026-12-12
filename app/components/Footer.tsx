import Link from "next/link";
import Logo from "./Logo";
import { ADDRESS, EMAIL } from "../lib/site";

const columns = [
  {
    title: "Services",
    links: [
      { href: "/#services", label: "Website Development" },
      { href: "/#services", label: "Google Workspace" },
      { href: "/#services", label: "Cloud Computing" },
      { href: "/#services", label: "VoIP Telephony" },
      { href: "/#remote-support", label: "Remote IT Support" },
    ],
  },
  {
    title: "IT Tools",
    links: [
      { href: "/help-desk", label: "Help Desk" },
      { href: "/#remote-support", label: "Remote Support" },
      { href: "/tools/system-check", label: "System Check" },
      { href: "/insights", label: "IT Insights" },
      { href: "/deals", label: "IT Deals" },
      { href: "/faq", label: "FAQs" },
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
            Internet consulting since 2001: web development, Google Workspace, cloud computing, VoIP and remote IT support for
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
        <p className="mx-auto max-w-7xl px-5 py-6 text-center text-xs sm:px-6 lg:px-8">© 2004–2018 Accunet Inc. All rights reserved.</p>
      </div>
    </footer>
  );
}
