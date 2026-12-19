"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useMemo } from "react";
import TitleGrid from "./TitleGrid";
import { useViewer } from "./ViewerProvider";

export default function SearchView() {
  const { catalog } = useViewer();
  const q = (useSearchParams().get("q") ?? "").trim().toLowerCase();

  const results = useMemo(() => {
    if (!q) return [];
    const words = q.split(/\s+/);
    return catalog
      .map((t) => {
        const name = t.name.toLowerCase();
        const people = [...t.directors, ...t.cast].join(" ").toLowerCase();
        const rest = [t.logline, t.synopsis, ...t.genres, String(t.year)].join(" ").toLowerCase();
        let score = 0;
        for (const w of words) {
          if (name.startsWith(w)) score += 6;
          else if (name.includes(w)) score += 4;
          else if (people.includes(w)) score += 3;
          else if (rest.includes(w)) score += 1;
          else return { t, score: 0 };
        }
        return { t, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.t);
  }, [catalog, q]);

  const related = [...new Set(results.flatMap((t) => t.genres))].slice(0, 6);

  return (
    <div className="pt-24 sm:pt-28">
      {related.length > 0 && (
        <p className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-1 px-(--gutter) text-fg-2">
          <span className="text-muted">Explore titles related to:</span>
          {related.map((g, i) => (
            <span key={g} className="flex items-center gap-3">
              <Link href={`/films?genre=${encodeURIComponent(g)}`} className="hover:text-fg hover:underline">
                {g}
              </Link>
              {i < related.length - 1 && <span className="text-muted">|</span>}
            </span>
          ))}
        </p>
      )}
      {results.length > 0 ? (
        <TitleGrid items={results} />
      ) : (
        <div className="mx-auto max-w-md px-6 py-24 text-fg-2">
          {q ? (
            <>
              <p>Your search for &ldquo;{q}&rdquo; did not have any matches.</p>
              <p className="mt-4">Suggestions:</p>
              <ul className="mt-2 list-disc space-y-1 pl-6">
                <li>Try different keywords</li>
                <li>Search for a director or actor</li>
                <li>Try a genre, like comedy or sci-fi</li>
              </ul>
            </>
          ) : (
            <p className="text-center">Search by title, person or genre.</p>
          )}
        </div>
      )}
    </div>
  );
}
