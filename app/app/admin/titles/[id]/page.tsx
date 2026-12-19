import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import ActionButton from "@/components/admin/ActionButton";
import StatusPill, { SourceLabel } from "@/components/admin/StatusPill";
import TitleForm from "@/components/admin/TitleForm";
import TmdbMatch from "@/components/admin/TmdbMatch";
import { enrichTitle } from "@/lib/actions/library";
import { db } from "@/lib/db";
import { title } from "@/lib/db/schema";
import { getTmdbKey } from "@/lib/settings";

export const metadata: Metadata = { title: "Edit film" };

export default async function EditTitle({ params, searchParams }: PageProps<"/admin/titles/[id]">) {
  const { id } = await params;
  const saved = (await searchParams).saved === "1";
  const [[t], tmdbKey] = await Promise.all([db.select().from(title).where(eq(title.id, id)), getTmdbKey()]);
  if (!t) notFound();

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-3xl font-bold tracking-tight">{t.name}</h1>
        <StatusPill status={t.status} />
        {t.status === "ready" && (
          <Link href={`/watch/${t.id}`} className="ml-auto rounded bg-white px-4 py-2 text-sm font-semibold text-black hover:bg-white/85">Play</Link>
        )}
      </div>
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <TitleForm key={t.updatedAt.toISOString()} initial={t} saved={saved} />
        <aside className="space-y-6 text-sm">
          {t.backdropUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={t.backdropUrl} alt="" className="aspect-video w-full rounded-lg bg-bg-3 object-cover" />
          )}
          <section className="rounded-xl border border-line bg-bg-2 p-5">
            <h2 className="mb-3 text-xs font-semibold tracking-[0.18em] text-muted uppercase">Source</h2>
            <p className="font-semibold"><SourceLabel source={t.source} /></p>
            {t.localPath && <p className="mt-1 font-mono text-xs break-all text-fg-2">{t.localPath}</p>}
            {t.archiveId && (
              <a href={`https://archive.org/details/${t.archiveId}`} target="_blank" rel="noreferrer" className="mt-1 block text-fg-2 hover:underline">
                archive.org/details/{t.archiveId} ↗
              </a>
            )}
            {t.source === "web" && t.videoUrl && <p className="mt-1 text-xs break-all text-fg-2">{t.videoUrl}</p>}
          </section>
          <section className="rounded-xl border border-line bg-bg-2 p-5">
            <h2 className="mb-3 text-xs font-semibold tracking-[0.18em] text-muted uppercase">Details from TMDB</h2>
            {tmdbKey ? (
              <>
                <p className="mb-3 text-fg-2">
                  {t.tmdbId ? (
                    <>Matched to <a className="underline" href={`https://www.themoviedb.org/movie/${t.tmdbId}`} target="_blank" rel="noreferrer">TMDB #{t.tmdbId}</a>.</>
                  ) : (
                    "Not matched yet. Uses the title and year above."
                  )}
                </p>
                <ActionButton action={enrichTitle.bind(null, t.id, undefined)} pendingLabel="Looking up…">
                  {t.tmdbId ? "Refresh details" : "Fetch details"}
                </ActionButton>
                <TmdbMatch titleId={t.id} />
              </>
            ) : (
              <p className="text-fg-2">
                <Link href="/settings#tmdb" className="underline">Add a TMDB key</Link> to fill in the synopsis, cast, rating and artwork automatically.
              </p>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
