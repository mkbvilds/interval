"use client";

import { useEffect, useState } from "react";
import type { TitleCard } from "@/lib/media";
import { ChevronLeft, ChevronRight } from "../ui/icons";
import TitleTile from "./TitleTile";

type Props = {
  title: string;
  items: TitleCard[];
  kind?: "top10" | "continue";
  progress?: Record<string, number>;
};

const GAP = "0.5rem";

function usePerView(kind?: string) {
  const [per, setPer] = useState(6);
  useEffect(() => {
    const compute = () => {
      const w = window.innerWidth;
      const base = w < 640 ? 2 : w < 900 ? 3 : w < 1200 ? 4 : w < 1500 ? 5 : 6;
      setPer(kind === "top10" ? Math.max(2, base - 1) : base);
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, [kind]);
  return per;
}

export default function Row({ title, items, kind, progress }: Props) {
  const per = usePerView(kind);
  const [page, setPage] = useState(0);
  const [moved, setMoved] = useState(false);
  const pages = Math.max(1, Math.ceil(items.length / per));
  const current = Math.min(page, pages - 1);
  // The last page lines up flush with the right edge instead of leaving a gap.
  const offset = Math.max(0, Math.min(current * per, items.length - per));

  function go(delta: number) {
    setMoved(true);
    setPage((p) => (Math.min(p, pages - 1) + delta + pages) % pages);
  }

  return (
    <section className="group/row relative my-[3vw] first:mt-0" aria-label={title}>
      <div className="flex items-end justify-between px-(--gutter)">
        <h2 className="text-base font-semibold tracking-tight text-fg-2 sm:text-xl">{title}</h2>
        {pages > 1 && (
          <ol className="hidden gap-0.5 opacity-0 transition-opacity group-hover/row:opacity-100 md:flex" aria-hidden>
            {Array.from({ length: pages }, (_, i) => (
              <li key={i} className={`h-0.5 w-3 ${i === current ? "bg-fg-2" : "bg-white/25"}`} />
            ))}
          </ol>
        )}
      </div>

      <div className="relative mt-2 sm:mt-3">
        <div className="no-scrollbar overflow-x-auto px-(--gutter) md:overflow-visible">
          <ul
            className="flex transition-transform duration-700 ease-[cubic-bezier(0.5,0,0.1,1)]"
            style={{
              gap: GAP,
              transform: `translateX(calc(${-offset} * (100% + ${GAP}) / ${per}))`,
            }}
          >
            {items.map((card, i) => (
              <li
                key={card.id}
                className="shrink-0"
                style={{ width: `calc((100% - ${per - 1} * ${GAP}) / ${per})` }}
              >
                <TitleTile
                  card={card}
                  rank={kind === "top10" ? i + 1 : undefined}
                  progress={kind === "continue" ? (progress?.[card.id] ?? 0) : undefined}
                />
              </li>
            ))}
          </ul>
        </div>

        {pages > 1 && (
          <>
            {moved && (
              <Arrow side="left" onClick={() => go(-1)} />
            )}
            <Arrow side="right" onClick={() => go(1)} />
          </>
        )}
      </div>
    </section>
  );
}

function Arrow({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "Previous titles" : "More titles"}
      className={`absolute inset-y-0 z-10 hidden w-(--gutter) place-items-center bg-black/50 text-white opacity-0 transition hover:bg-black/70 group-hover/row:opacity-100 focus-visible:opacity-100 md:grid ${
        side === "left" ? "left-0 rounded-r" : "right-0 rounded-l"
      }`}
    >
      {side === "left" ? (
        <ChevronLeft className="h-8 w-8 transition-transform hover:scale-125" />
      ) : (
        <ChevronRight className="h-8 w-8 transition-transform hover:scale-125" />
      )}
    </button>
  );
}
