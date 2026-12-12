import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "../components/PageHero";
import VendorApplyForm from "./VendorApplyForm";

export const metadata: Metadata = {
  title: "Become a Vendor Partner",
  description: "List your IT products with Accunet Inc. We recommend them to our customers through tracked partner links and you pay commission only on real sales.",
  alternates: { canonical: "/partners" },
};

const steps = [
  { title: "Apply", text: "Tell us about your company and products. We review every application." },
  { title: "Get approved", text: "You receive an email invite to set your password and open your vendor dashboard." },
  { title: "Add products", text: "Upload products with images, prices and your product page link." },
  { title: "Earn sales", text: "We share your products through tracked links. You see every click and report each sale." },
];

const perks = [
  "Pay only for real sales, never for listings",
  "Live dashboard with clicks, sales and commission",
  "Recommended by a trusted IT support team",
  "Automatic sale reporting with a postback link",
];

export default function PartnersPage() {
  return (
    <main id="main" className="flex-1 bg-brand-50/60">
      <PageHero
        eyebrow="Vendor partners"
        title="Sell your IT products through Accunet"
        text="We recommend tools our customers actually need. Join as a vendor, list your products and pay commission only when we send you a sale."
        crumbs={[{ href: "/", label: "Home" }, { label: "Partners" }]}
      >
        <div className="animate-fade-up mt-8 flex flex-wrap gap-3">
          <a href="#apply" className="rounded-md bg-gold-500 px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-brand-900 hover:bg-gold-400">Apply now</a>
          <Link href="/login" className="rounded-md border border-white/40 px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-white hover:border-white">Vendor login</Link>
        </div>
      </PageHero>

      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 sm:py-20 lg:px-8">
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} data-reveal className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-gold-500 text-sm font-extrabold text-brand-900">{i + 1}</span>
              <h2 className="mt-4 font-bold">{s.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{s.text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_360px]">
          <VendorApplyForm />
          <aside className="h-fit rounded-2xl bg-brand-800 p-6 text-white">
            <h2 className="font-bold">Why partner with us</h2>
            <ul className="mt-5 space-y-3 text-sm text-white/85">
              {perks.map((p) => (
                <li key={p} className="flex gap-3"><span className="text-gold-400" aria-hidden>✓</span>{p}</li>
              ))}
            </ul>
            <p className="mt-6 border-t border-white/15 pt-5 text-xs text-white/60">
              How tracking works: each product gets its own Accunet link. When a visitor clicks it, we record the click and send them to your page with a
              click ID. Report the sale with that ID and the commission appears in both dashboards.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
