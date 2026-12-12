"use client";

import { useActionState, useEffect } from "react";
import { toast } from "../../components/ui/toast";
import { updatePassword, type AuthResult } from "../../actions/auth";
import { Field, FormAlert, inputClass } from "../../components/ui/form";
import I from "../../components/ui/I";

export default function PasswordForm() {
  const [state, action, pending] = useActionState<AuthResult, FormData>(updatePassword, {});
  useEffect(() => {
    if (state.error) {
      sessionStorage.removeItem("accunet-pw");
      toast.error("Couldn't update password", state.error);
    }
  }, [state]);
  return (
    <form action={action} onSubmit={() => sessionStorage.setItem("accunet-pw", "1")} className="rounded-2xl bg-white p-6 shadow-xl shadow-brand-950/10 ring-1 ring-slate-200 sm:p-8">
      <h1 className="text-2xl font-extrabold tracking-tight">Set your password</h1>
      <p className="mt-1 text-sm text-slate-500">Choose a password for your Accunet account (at least 8 characters).</p>
      <div className="mt-6 space-y-4">
        <Field label="New password" htmlFor="p-1">
          <input id="p-1" name="password" type="password" autoComplete="new-password" minLength={8} required className={inputClass} />
        </Field>
        <Field label="Confirm password" htmlFor="p-2">
          <input id="p-2" name="confirm" type="password" autoComplete="new-password" minLength={8} required className={inputClass} />
        </Field>
      </div>
      <div className="mt-4"><FormAlert>{state.error}</FormAlert></div>
      <button type="submit" disabled={pending} className="inline-flex items-center justify-center gap-1.5 mt-6 w-full rounded-md bg-brand-700 py-3.5 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-brand-800 disabled:opacity-60"><I name="check" />
        {pending ? "Saving…" : "Save and continue"}
      </button>
    </form>
  );
}
