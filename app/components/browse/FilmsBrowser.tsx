"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import TitleGrid from "./TitleGrid";
import { useViewer } from "./ViewerProvider";

const sorts = {
  suggested: "Suggestions for you",
  year: "Release year",
  az: "A–Z",
  short: "Shortest first",
} as const;

export default function FilmsBrowser() {
  const { catalog } = useViewer();
  const router = useRouter();
  const genre = useSearchParams().get("genre");
  const [sort, setSort] = useState<keyof typeof sorts>("suggested");

  const genres = useMemo(
    () => [...new Set(catalog.flatMap((t) => t.genres))].sort((a, b) => a.localeCompare(b)),
    [catalog],
  );

  const items = useMemo(() => {
    const list = genre ? catalog.filter((t) => t.genres.includes(genre)) : [...catalog];
    if (sort === "year") list.sort((a, b) => b.year - a.year);
    if (sort === "az") list.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "short") list.sort((a, b) => a.durationSec - b.durationSec);
    return list;
  }, [catalog, genre, sort]);

  const setGenre = (g: string | null) =>
    router.replace(g ? `/films?genre=${encodeURIComponent(g)}` : "/films", { scroll: false });

  return (
    <div className="pt-24 sm:pt-28">
      <div className="flex flex-wrap items-end justify-between gap-4 px-(--gutter)">
        <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{genre ?? "Films"}</h1>
        <label className="flex items-center gap-2 text-sm text-fg-2">
          Sort
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as keyof typeof sorts)}
            className="border border-white/40 bg-black px-3 py-1.5 text-sm text-fg"
          >
            {Object.entries(sorts).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="no-scrollbar mt-6 mb-8 flex gap-2 overflow-x-auto px-(--gutter)">
        <Chip active={!genre} onClick={() => setGenre(null)}>
          All
        </Chip>
        {genres.map((g) => (
          <Chip key={g} active={g === genre} onClick={() => setGenre(g)}>
            {g}
          </Chip>
        ))}
      </div>

      <TitleGrid items={items} />
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition ${
        active ? "border-white bg-white text-black" : "border-white/30 text-fg-2 hover:border-white/70 hover:text-fg"
      }`}
    >
      {children}
    </button>
  );
}
