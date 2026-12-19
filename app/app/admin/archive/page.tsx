import type { Metadata } from "next";
import Link from "next/link";
import { isNotNull } from "drizzle-orm";
import ArchiveAdd from "@/components/admin/ArchiveAdd";
import { ARCHIVE_COLLECTIONS, searchArchive } from "@/lib/archive";
import { db } from "@/lib/db";
import { title } from "@/lib/db/schema";

export const metadata: Metadata = { title: "Internet Archive" };

export default async function ArchivePage({ searchParams }: PageProps<"/admin/archive">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const collection = typeof sp.c === "string" ? sp.c : "feature_films";
  const page = Math.max(1, Number(sp.page) || 1);

  const [result, added] = await Promise.all([
    searchArchive({ q, collection, page }).catch((e: Error) => ({ error: e.message })),
    db.select({ id: title.id, archiveId: title.archiveId }).from(title).where(isNotNull(title.archiveId)),
  ]);
  const addedIds = new Map(added.map((a) => [a.archiveId!, a.id]));
  const link = (o: Record<string, string | number>) =>
    `/admin/archive?${new URLSearchParams({ q, c: collection, ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)])) })}`;

  return (
    <>
      <h1 className="font-display text-3xl font-bold tracking-tight">Internet Archive</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Thousands of public-domain and openly licensed films, from silent classics to 1950s B-movies. Adding one puts it in
        your library; it streams from archive.org when you watch.
      </p>

      <form className="mt-6 flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search titles, e.g. Nosferatu"
          className="h-10 min-w-64 flex-1 rounded border border-white/15 bg-bg-2 px-3 text-sm focus:border-white/60 focus:outline-none"
        />
        <select name="c" defaultValue={collection} className="h-10 rounded border border-white/15 bg-bg-2 px-3 text-sm">
          {ARCHIVE_COLLECTIONS.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <button className="h-10 rounded bg-white px-5 text-sm font-semibold text-black hover:bg-white/85">Search</button>
      </form>

      {"error" in result ? (
        <p className="mt-8 rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-accent-2">
          {result.error}. Check your internet connection and try again.
        </p>
      ) : (
        <>
          <p className="mt-6 text-sm text-muted">
            {result.total.toLocaleString()} films · most watched first
          </p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.hits.map((h) => (
              <li key={h.identifier} className="flex gap-4 rounded-xl border border-line bg-bg-2 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={h.thumb} alt="" loading="lazy" className="h-28 w-20 shrink-0 rounded bg-bg-3 object-cover" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="line-clamp-2 font-semibold leading-snug">{h.title}</p>
                  <p className="text-xs text-muted">
                    {h.year ?? "Year unknown"} · {h.downloads.toLocaleString()} views
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-fg-2">{h.description}</p>
                  <div className="mt-auto flex items-center gap-3 pt-2">
                    <ArchiveAdd identifier={h.identifier} addedAs={addedIds.get(h.identifier) ?? null} />
                    <a
                      href={`https://archive.org/details/${h.identifier}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-muted hover:text-fg hover:underline"
                    >
                      Rights &amp; details ↗
                    </a>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex justify-center gap-3 text-sm">
            {page > 1 && <Link href={link({ page: page - 1 })} className="rounded border border-white/20 px-4 py-2 hover:bg-white/10">Previous</Link>}
            {page * 36 < result.total && <Link href={link({ page: page + 1 })} className="rounded border border-white/20 px-4 py-2 hover:bg-white/10">Next</Link>}
          </div>
        </>
      )}
    </>
  );
}
