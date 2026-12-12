import Link from "next/link";
import type { Session } from "../lib/auth";
import I from "../components/ui/I";

/** Shown instead of vendor tools until the account is approved. Returns null when approved. */
export default function VendorGate({ session }: { session: Session }) {
  const v = session.vendor;
  if (v?.status === "approved") return null;
  const copy = !v
    ? { title: "No vendor profile on this account", text: "This login isn't linked to a vendor yet. Apply on the Partners page or contact us." }
    : v.status === "pending"
      ? { title: "Your application is under review", text: "We review new partners within two business days. You'll get an email when you're approved." }
      : v.status === "suspended"
        ? { title: "Your vendor account is paused", text: "Your products are hidden for now. Please contact us to reactivate it." }
        : { title: "Your application wasn't approved", text: "Thanks for your interest. Contact us if you'd like to discuss it." };
  return (
    <div className="mx-auto max-w-xl rounded-2xl bg-white p-8 text-center ring-1 ring-slate-200">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gold-500/20 text-2xl" aria-hidden>⏳</div>
      <h1 className="mt-5 text-xl font-bold">{copy.title}</h1>
      <p className="mt-2 text-sm text-slate-600">{copy.text}</p>
      <div className="mt-6 flex justify-center gap-3">
        {!v && <Link href="/partners" className="inline-flex items-center gap-1.5 rounded-md bg-brand-700 px-4 py-2 text-sm font-bold text-white"><I name="send" />Apply as a vendor</Link>}
        <Link href="/#contact" className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-4 py-2 text-sm font-bold"><I name="mail" />Contact us</Link>
      </div>
    </div>
  );
}
