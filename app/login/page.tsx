import type { Metadata } from "next";
import Link from "next/link";
import LoginForm from "./LoginForm";
import { isSupabaseConfigured } from "../lib/supabase/env";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function LoginPage() {
  return (
    <main id="main" className="flex flex-1 items-center bg-brand-700 bg-grid px-5 pt-28 pb-16 sm:pt-32">
      <div className="mx-auto w-full max-w-md">
        {!isSupabaseConfigured() && (
          <p className="mb-4 rounded-lg bg-gold-500/90 px-4 py-3 text-sm font-medium text-brand-900">
            Setup needed: add your Supabase keys to <code>.env.local</code> and restart the server. See <code>SETUP.md</code>.
          </p>
        )}
        <LoginForm />
        <p className="mt-6 text-center text-sm text-white/75">
          Want to sell through Accunet? <Link href="/partners" className="font-semibold text-gold-400 hover:underline">Apply as a vendor</Link>
        </p>
      </div>
    </main>
  );
}
