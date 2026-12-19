"use client";

import { useActionState } from "react";
import { saveOwner } from "@/lib/actions/viewer";

const input = "mt-1.5 w-full rounded border border-white/15 bg-bg px-3 py-2 text-sm text-fg focus:border-white/60 focus:outline-none";

export default function OwnerForm({ name, email }: { name: string; email: string }) {
  const [state, action, pending] = useActionState(saveOwner, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm">
        <span className="font-medium text-fg-2">Name</span>
        <input name="name" defaultValue={name} required className={input} />
      </label>
      <label className="block text-sm">
        <span className="font-medium text-fg-2">Email</span>
        <input name="email" type="email" defaultValue={email} required className={input} />
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="rounded bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-60">
          {pending ? "Saving…" : "Save"}
        </button>
        {state?.saved && <span className="text-sm text-ok">Saved.</span>}
        {state?.error && <span className="text-sm text-accent-2">{state.error}</span>}
      </div>
    </form>
  );
}
