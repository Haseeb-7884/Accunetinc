"use client";

import { useActionState, useEffect, useState } from "react";
import { sendReset, signIn, type AuthResult } from "../actions/auth";
import { Field, FormAlert, inputClass } from "../components/ui/form";
import { toast } from "../components/ui/toast";
import I from "../components/ui/I";

export default function LoginForm() {
  const [state, action, pending] = useActionState<AuthResult, FormData>(signIn, {});
  const [reset, resetAction, resetting] = useActionState<AuthResult, FormData>(sendReset, {});
  const [next, setNext] = useState("");
  const [linkError, setLinkError] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect -- reads the URL once after hydration */
    setNext(p.get("next") ?? "");
    setLinkError(p.get("error") === "link");
    /* eslint-enable react-hooks/set-state-in-effect */
    if (p.get("signed_out")) {
      toast.success("You've been logged out", "See you next time.");
      p.delete("signed_out");
      window.history.replaceState(null, "", `${location.pathname}${p.size ? `?${p}` : ""}`);
    }
  }, []);

  // Feedback for each attempt
  useEffect(() => {
    if (state.error) {
      sessionStorage.removeItem("accunet-signin");
      toast.error("Couldn't sign in", state.error);
    }
  }, [state]);
  useEffect(() => {
    if (reset.message) toast.success("Check your inbox", reset.message);
    if (reset.error) toast.error("Couldn't send the link", reset.error);
  }, [reset]);

  return (
    <form action={action} onSubmit={() => sessionStorage.setItem("accunet-signin", "1")} className="rounded-2xl bg-white p-6 shadow-xl shadow-brand-950/10 ring-1 ring-slate-200 sm:p-8">
      <h1 className="text-2xl font-extrabold tracking-tight">Sign in</h1>
      <p className="mt-1 text-sm text-slate-500">Admin and vendor partner accounts.</p>
      <input type="hidden" name="next" value={next} />
      <div className="mt-6 space-y-4">
        <Field label="Email" htmlFor="l-email">
          <input id="l-email" name="email" type="email" autoComplete="email" required className={inputClass} />
        </Field>
        <Field label="Password" htmlFor="l-pass">
          <input id="l-pass" name="password" type="password" autoComplete="current-password" required className={inputClass} />
        </Field>
      </div>
      <div className="mt-4 space-y-2">
        <FormAlert>{state.error || reset.error || (linkError ? "That link has expired or was already used. Sign in or request a new one." : "")}</FormAlert>
        {reset.message && <p className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{reset.message}</p>}
      </div>
      <button type="submit" disabled={pending} className="mt-6 w-full rounded-md bg-brand-700 py-3.5 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-brand-800 disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <button type="submit" formAction={resetAction} formNoValidate disabled={resetting} className="inline-flex items-center justify-center gap-1.5 mt-3 w-full text-sm font-semibold text-brand-700 hover:underline"><I name="send" />
        {resetting ? "Sending…" : "Forgot password? Email me a reset link"}
      </button>
    </form>
  );
}
