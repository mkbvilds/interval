"use client";

import Link from "next/link";
import TitleGrid from "./TitleGrid";
import { useViewer } from "./ViewerProvider";

export default function MyListView() {
  const { catalog, inList } = useViewer();
  const items = catalog.filter((t) => inList(t.id));

  return (
    <div className="pt-24 sm:pt-28">
      <h1 className="mb-8 px-(--gutter) font-display text-4xl font-extrabold tracking-tight sm:text-5xl">My List</h1>
      {items.length ? (
        <TitleGrid items={items} />
      ) : (
        <div className="px-(--gutter) py-16 text-center">
          <p className="text-lg text-fg-2">You haven&apos;t added any titles to your list yet.</p>
          <p className="mt-1 text-muted">Hover over a title and press + to save it here.</p>
          <Link href="/browse" className="mt-6 inline-block rounded bg-white px-6 py-2.5 font-bold text-black hover:bg-white/80">
            Find something to watch
          </Link>
        </div>
      )}
    </div>
  );
}
