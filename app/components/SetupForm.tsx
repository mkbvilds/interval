"use client";

import { useActionState } from "react";
import { completeSetup } from "@/lib/actions/viewer";
import { ChevronRight } from "./ui/icons";

const field =
  "peer h-14 w-full rounded border border-white/25 bg-black/60 px-4 pt-4 text-fg placeholder-transparent focus:border-white focus:outline-none";
const label =
  "pointer-events-none absolute top-1.5 left-4 text-xs text-muted transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-focus:top-1.5 peer-focus:text-xs";

export default function SetupForm() {
  const [state, action, pending] = useActionState(completeSetup, undefined);

  return (
    <form action={action} className="mt-10 w-full animate-rise space-y-3 text-left [animation-delay:160ms]">
      {state?.error && (
        <p role="alert" className="rounded bg-accent/15 px-4 py-3 text-sm text-accent-2">{state.error}</p>
      )}
      <div className="relative">
        <input id="name" name="name" required autoFocus autoComplete="name" placeholder="Your name" className={field} />
        <label htmlFor="name" className={label}>Your name</label>
      </div>
      <div className="relative">
        <input id="email" name="email" type="email" required autoComplete="email" placeholder="Email" className={field} />
        <label htmlFor="email" className={label}>Email</label>
      </div>
      <button
        disabled={pending}
        className="mt-2 inline-flex h-14 w-full items-center justify-center gap-2 rounded bg-accent text-lg font-bold text-white transition hover:bg-accent-2 disabled:opacity-60"
      >
        {pending ? "Setting up…" : "Start watching"} <ChevronRight className="h-5 w-5" />
      </button>
      <p className="pt-1 text-center text-xs text-muted">
        Your email is only saved in Interval&apos;s database on this Mac. There&apos;s no account and no password.
      </p>
    </form>
  );
}
