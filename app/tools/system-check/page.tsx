import type { Metadata } from "next";
import PageHero from "../../components/PageHero";
import SystemCheck from "./SystemCheck";

export const metadata: Metadata = {
  title: "Free System Check – Device, Browser & Connection Info",
  description: "Free online system check from Accunet Inc. See your operating system, browser, screen, connection type and response time, then attach it to a support ticket.",
  alternates: { canonical: "/tools/system-check" },
};

export default function SystemCheckPage() {
  return (
    <main id="main" className="flex-1 bg-brand-50/60">
      <PageHero
        eyebrow="Free IT tool"
        title="System Check"
        text="Instantly see the details our technicians usually ask for: your device, browser, screen and connection. Share them with one click."
        crumbs={[{ href: "/", label: "Home" }, { href: "/#it-tools", label: "IT Tools" }, { label: "System Check" }]}
      />
      <div className="mx-auto max-w-5xl px-5 py-14 sm:px-6 sm:py-20 lg:px-8">
        <SystemCheck />
      </div>
    </main>
  );
}
