import type { Metadata } from "next";
import PageHero from "../components/PageHero";
import BookingForm from "./BookingForm";

export const metadata: Metadata = {
  title: "Book Remote IT Support",
  description: "Book a remote IT support session or monthly care plan with Accunet Inc. Pick a plan, tell us what needs fixing and we confirm the time.",
  alternates: { canonical: "/book" },
};

export default function BookPage() {
  return (
    <main id="main" className="flex-1 bg-brand-50/60">
      <PageHero
        eyebrow="Remote IT support"
        title="Book a support session"
        text="Pick a plan and tell us what's wrong. We confirm a time with you before anything is charged."
        crumbs={[{ href: "/", label: "Home" }, { href: "/#remote-support", label: "Remote support" }, { label: "Book" }]}
      />
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 sm:py-20 lg:px-8">
        <BookingForm />
      </div>
    </main>
  );
}
