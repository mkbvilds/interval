"use client";

import type { TitleCard } from "@/lib/media";
import TitleTile from "./TitleTile";

export default function TitleGrid({ items }: { items: TitleCard[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-2 gap-y-8 px-(--gutter) sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
      {items.map((card) => (
        <li key={card.id}>
          <TitleTile card={card} />
        </li>
      ))}
    </ul>
  );
}
