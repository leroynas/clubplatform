"use client";

import { useActionState } from "react";
import { signIn } from "./actions";
import { buttonStyles } from "@/components/ui";

export default function LoginPage() {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Clubplatform</p>
        <h1 className="mt-1 text-xl font-semibold">Inloggen</h1>
        <p className="mt-1 text-sm text-slate-500">Voor vrijwilligers van aangesloten clubs.</p>
        <form action={action} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">E-mail</span>
            <input
              name="email"
              type="email"
              required
              autoComplete="username"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Wachtwoord</span>
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            />
          </label>
          {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
          <button disabled={pending} className={`${buttonStyles.primary} w-full`}>
            {pending ? "Bezig…" : "Inloggen"}
          </button>
        </form>
      </div>
    </div>
  );
}
