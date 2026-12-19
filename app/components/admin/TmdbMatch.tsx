"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { enrichTitle } from "@/lib/actions/library";

/** For when the automatic match is wrong: paste the TMDB link or number. */
export default function TmdbMatch({ titleId }: { titleId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>();
  const [pending, start] = useTransition();

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-3 block text-xs text-muted hover:text-fg hover:underline">
        Wrong film? Match it by hand
      </button>
    );

  return (
    <form
      className="mt-3 space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        const id = Number(value.match(/movie\/(\d+)/)?.[1] ?? value.trim());
        if (!Number.isInteger(id) || id <= 0) return setMsg({ error: "Paste a TMDB movie link or its number." });
        start(async () => {
          setMsg(await enrichTitle(titleId, id));
          router.refresh();
        });
      }}
    >
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="themoviedb.org/movie/603 or 603"
        className="w-full rounded border border-white/15 bg-bg px-3 py-2 text-sm focus:border-white/60 focus:outline-none"
      />
      <button disabled={pending} className="rounded bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/15 disabled:opacity-60">
        {pending ? "Matching…" : "Use this film"}
      </button>
      {msg?.ok && <p className="text-xs text-ok">{msg.ok}</p>}
      {msg?.error && <p className="text-xs text-accent-2">{msg.error}</p>}
    </form>
  );
}
