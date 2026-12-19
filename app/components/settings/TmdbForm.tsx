"use client";

import { useActionState } from "react";
import { saveTmdbKey } from "@/lib/actions/library";

export default function TmdbForm({ hasSavedKey, fromEnv }: { hasSavedKey: boolean; fromEnv: boolean }) {
  const [state, action, pending] = useActionState(saveTmdbKey, undefined);
  return (
    <form action={action}>
      <p className="mb-4 text-sm text-fg-2">
        TMDB fills in posters, backdrops, cast, synopsis and age rating for every film. It&apos;s free:{" "}
        <a href="https://www.themoviedb.org/signup" target="_blank" rel="noreferrer" className="underline">make an account</a>, then copy the
        API key (or Read Access Token) from{" "}
        <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noreferrer" className="underline">themoviedb.org/settings/api</a>.
      </p>
      <div className="flex flex-wrap gap-2">
        <input
          name="tmdbKey"
          type="password"
          autoComplete="off"
          placeholder={hasSavedKey ? "•••••••• saved (paste a new one to replace)" : fromEnv ? "Using TMDB_API_KEY from the environment" : "Paste your TMDB key"}
          className="h-10 min-w-64 flex-1 rounded border border-white/15 bg-bg px-3 text-sm focus:border-white/60 focus:outline-none"
        />
        <button disabled={pending} className="h-10 rounded bg-white px-5 text-sm font-semibold text-black hover:bg-white/85 disabled:opacity-60">
          {pending ? "Checking…" : "Save key"}
        </button>
      </div>
      {hasSavedKey && <p className="mt-2 text-xs text-muted">Save an empty box to remove the key.</p>}
      {state?.ok && <p className="mt-2 text-sm text-ok">{state.ok}</p>}
      {state?.error && <p role="alert" className="mt-2 text-sm text-accent-2">{state.error}</p>}
    </form>
  );
}
