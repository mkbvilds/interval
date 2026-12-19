"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addFromArchive } from "@/lib/actions/library";

export default function ArchiveAdd({ identifier, addedAs }: { identifier: string; addedAs: string | null }) {
  const [pending, start] = useTransition();
  const [id, setId] = useState(addedAs);
  const [error, setError] = useState<string | null>(null);

  if (id)
    return (
      <Link href={`/title/${id}`} className="rounded bg-ok/15 px-3 py-1.5 text-xs font-semibold text-ok hover:bg-ok/25">
        In your library
      </Link>
    );

  return (
    <span className="flex flex-col">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await addFromArchive(identifier);
            if (r?.id) setId(r.id);
            else setError(r?.error ?? "Couldn't add it.");
          })
        }
        className="rounded bg-accent px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white hover:bg-accent-2 disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add to library"}
      </button>
      {error && <span className="mt-1 text-xs text-accent-2">{error}</span>}
    </span>
  );
}
