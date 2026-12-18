import type { Metadata } from "next";
import { Suspense } from "react";
import PageHero from "../components/PageHero";
import TrackView from "./TrackView";

export const metadata: Metadata = {
  title: "Track My Request",
  description: "Check the status of your Accunet Inc. booking, support ticket or request with your reference number and email.",
  alternates: { canonical: "/track" },
  robots: { index: false, follow: true },
};

export default function TrackPage() {
  return (
    <main id="main" className="flex-1 bg-brand-50/60">
      <PageHero
        eyebrow="Track my request"
        title="Where is my request?"
        text="See the status of your booking, ticket or request, and every update from our team."
        crumbs={[{ href: "/", label: "Home" }, { label: "Track my request" }]}
      />
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-6 sm:py-14 lg:px-8">
        <Suspense>
          <TrackView />
        </Suspense>
      </div>
    </main>
  );
}
