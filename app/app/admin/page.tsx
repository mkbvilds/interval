import type { Metadata } from "next";
import Link from "next/link";
import { asc, desc } from "drizzle-orm";
import ActionButton from "@/components/admin/ActionButton";
import ArtworkMaker from "@/components/admin/ArtworkMaker";
import StatusPill, { SourceLabel } from "@/components/admin/StatusPill";
import { enrichAll, rescan } from "@/lib/actions/library";
import { db } from "@/lib/db";
import { title } from "@/lib/db/schema";
import { formatRuntime } from "@/lib/media";
import { getLibraryFolders, getTmdbKey } from "@/lib/settings";

export const metadata: Metadata = { title: "Library" };

export default async function LibraryHome({ searchParams }: PageProps<"/admin">) {
  const { show } = await searchParams;
  const [titles, folders, tmdbKey] = await Promise.all([
    db.select().from(title).orderBy(asc(title.status), desc(title.createdAt)),
    getLibraryFolders(),
    getTmdbKey(),
  ]);

  const filter = typeof show === "string" ? show : "all";
  const visible = titles.filter((t) => filter === "all" || t.source === filter || t.status === filter);
  const counts = {
    all: titles.length,
    local: titles.filter((t) => t.source === "local").length,
    archive: titles.filter((t) => t.source === "archive").length,
    web: titles.filter((t) => t.source === "web").length,
    missing: titles.filter((t) => t.status === "missing").length,
  };
  const unmatched = titles.filter((t) => !t.tmdbId && t.source !== "web").length;

  // Films that need a picture and can be opened here (local, or relayed from the archive).
  const needArt = titles
    .filter((t) => !t.backdropUrl && t.status === "ready" && (t.source === "local" || t.source === "archive"))
    .map((t) => ({
      id: t.id,
      name: t.name,
      src: t.source === "local" ? `/api/media/${t.id}` : `/api/remote/${t.id}`,
    }));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Your films</h1>
          <p className="text-sm text-muted">
            {titles.length} in your library
            {folders.length > 0 && ` · watching ${folders.length} folder${folders.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-3">
          {folders.length > 0 && (
            <ActionButton action={rescan} pendingLabel="Scanning…">Scan folders</ActionButton>
          )}
          {tmdbKey && unmatched > 0 && (
            <ActionButton action={enrichAll} pendingLabel="Fetching details…">
              Fetch details for {unmatched}
            </ActionButton>
          )}
          <Link href="/admin/titles/new" className="rounded px-4 py-2 text-sm font-semibold text-fg-2 hover:text-fg hover:underline">
            Add a video link
          </Link>
        </div>
      </div>

      {folders.length === 0 && (
        <Callout
          title="Bring in your own films"
          body="Point Interval at the folders where you keep movies (on this Mac or an external drive). It finds MP4, MOV, M4V, MKV and WebM files and adds them here."
          href="/settings#library"
          cta="Choose folders"
        />
      )}
      {!tmdbKey && titles.some((t) => t.source !== "web") && (
        <Callout
          title="Get posters, cast and synopses"
          body="Add a free TMDB key in Settings and Interval fills in each film's details and artwork automatically."
          href="/settings#tmdb"
          cta="Add TMDB key"
        />
      )}

      {needArt.length > 0 && (
        <div className="mt-6">
          <ArtworkMaker key={needArt.map((j) => j.id).join()} jobs={needArt} />
        </div>
      )}

      <nav className="mt-8 flex flex-wrap gap-2 text-sm">
        {(
          [
            ["all", "All"],
            ["local", "This Mac"],
            ["archive", "Internet Archive"],
            ["web", "Web links"],
            ["missing", "File missing"],
          ] as const
        )
          .filter(([k]) => k === "all" || counts[k] > 0)
          .map(([k, label]) => (
            <Link
              key={k}
              href={k === "all" ? "/admin" : `/admin?show=${k}`}
              className={`rounded-full px-3 py-1 ${filter === k ? "bg-white text-black" : "bg-white/10 text-fg-2 hover:bg-white/15"}`}
            >
              {label} <span className="opacity-60">{counts[k]}</span>
            </Link>
          ))}
      </nav>

      <div className="mt-4 overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-bg-2 text-xs tracking-wide text-muted uppercase">
            <tr>
              <th className="px-4 py-3 font-semibold">Title</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Source</th>
              <th className="px-4 py-3 font-semibold">Rating</th>
              <th className="px-4 py-3 font-semibold">Length</th>
              <th className="px-4 py-3 font-semibold">Added</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visible.map((t) => (
              <tr key={t.id} className="hover:bg-white/[0.03]">
                <td className="px-4 py-3">
                  <Link href={`/admin/titles/${t.id}`} className="flex items-center gap-3 font-semibold hover:underline">
                    {t.backdropUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={t.backdropUrl} alt="" className="aspect-video w-20 rounded bg-bg-3 object-cover" />
                    ) : (
                      <span className="aspect-video w-20 rounded bg-bg-3" />
                    )}
                    <span>
                      {t.name}
                      {t.featured && <span className="ml-2 rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-bold text-accent-2 uppercase">Featured</span>}
                      <span className="block text-xs font-normal text-muted">
                        {t.year}
                        {t.genres.length > 0 && ` · ${t.genres.join(", ")}`}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3"><StatusPill status={t.status} /></td>
                <td className="px-4 py-3 text-fg-2"><SourceLabel source={t.source} /></td>
                <td className="px-4 py-3 text-fg-2">{t.maturity || "—"}</td>
                <td className="px-4 py-3 text-fg-2">{t.durationSec ? formatRuntime(t.durationSec) : "—"}</td>
                <td className="px-4 py-3 text-fg-2">{t.createdAt.toLocaleDateString()}</td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted">Nothing here yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Callout({ title, body, href, cta }: { title: string; body: string; href: string; cta: string }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-4 rounded-xl border border-accent/30 bg-accent/[0.07] p-5">
      <div className="min-w-60 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm text-fg-2">{body}</p>
      </div>
      <Link href={href} className="rounded bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-2">{cta}</Link>
    </div>
  );
}
