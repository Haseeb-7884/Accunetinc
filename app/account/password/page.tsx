import type { Metadata } from "next";
import PasswordForm from "./PasswordForm";

export const metadata: Metadata = { title: "Set your password", robots: { index: false } };

export default function PasswordPage() {
  return (
    <main id="main" className="flex flex-1 items-center bg-brand-700 bg-grid px-5 pt-28 pb-16 sm:pt-32">
      <div className="mx-auto w-full max-w-md">
        <PasswordForm />
      </div>
    </main>
  );
}
