import "server-only";
import { and, desc, eq, gt, inArray, sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "./db";
import { myList, title, watchProgress, type Profile, type Title } from "./db/schema";
import { ensureDb } from "./db/setup";
import { KIDS_RATINGS, backdropSrc, frameTemplate, streamSrc, type TitleCard } from "./media";

export function toCard(t: Title): TitleCard {
  return {
    id: t.id,
    name: t.name,
    year: t.year,
    maturity: t.maturity,
    durationSec: t.durationSec,
    genres: t.genres,
    directors: t.directors,
    cast: t.cast,
    logline: t.logline,
    synopsis: t.synopsis,
    credit: t.credit,
    backdrop: backdropSrc(t),
    src: streamSrc(t),
    frameTemplate: frameTemplate(t),
    previewAtSec: t.previewAtSec,
  };
}

/** Every title this profile is allowed to see. */
export async function catalogFor(p: Pick<Profile, "isKids">) {
  await connection();
  await ensureDb();
  const rows = await db
    .select()
    .from(title)
    .where(
      and(eq(title.status, "ready"), p.isKids ? inArray(title.maturity, KIDS_RATINGS) : undefined),
    );
  return rows;
}

export async function getTitleFor(p: Pick<Profile, "isKids">, id: string) {
  const rows = await catalogFor(p);
  return rows.find((t) => t.id === id) ?? null;
}

export type Row = {
  id: string;
  title: string;
  kind?: "top10" | "continue";
  items: TitleCard[];
  /** For "continue" rows: 0–1 progress per title id */
  progress?: Record<string, number>;
};

export async function browseFor(p: Profile) {
  const all = await catalogFor(p);
  const byId = new Map(all.map((t) => [t.id, t]));
  const cards = (ts: Title[]) => ts.map(toCard);

  const [progressRows, listRows, trendingRows] = await Promise.all([
    db
      .select()
      .from(watchProgress)
      .where(eq(watchProgress.profileId, p.id))
      .orderBy(desc(watchProgress.updatedAt)),
    db.select().from(myList).where(eq(myList.profileId, p.id)).orderBy(desc(myList.createdAt)),
    // Profiles that watched each title in the last 30 days.
    db
      .select({ titleId: watchProgress.titleId, viewers: sql<number>`count(*)::int` })
      .from(watchProgress)
      .where(gt(watchProgress.updatedAt, sql`now() - interval '30 days'`))
      .groupBy(watchProgress.titleId),
  ]);

  const rows: Row[] = [];

  const continuing = progressRows.filter(
    (r) => byId.has(r.titleId) && !r.completed && r.positionSec > 10,
  );
  if (continuing.length) {
    rows.push({
      id: "continue",
      title: `Continue watching for ${p.name}`,
      kind: "continue",
      items: continuing.map((r) => toCard(byId.get(r.titleId)!)),
      progress: Object.fromEntries(
        continuing.map((r) => [r.titleId, r.durationSec ? r.positionSec / r.durationSec : 0]),
      ),
    });
  }

  const listed = listRows.map((r) => byId.get(r.titleId)).filter((t) => t !== undefined);
  if (listed.length) rows.push({ id: "my-list", title: "My List", items: cards(listed) });

  rows.push({
    id: "added",
    title: "Recently added",
    items: cards([...all].sort((a, b) => +b.createdAt - +a.createdAt).slice(0, 20)),
  });

  if (all.length >= 5) {
    const views = new Map(trendingRows.map((r) => [r.titleId, r.viewers]));
    const score = (t: Title) => (views.get(t.id) ?? 0) * 10 + t.boost + (t.featured ? 2 : 0);
    const top = [...all].sort((a, b) => score(b) - score(a) || b.year - a.year);
    rows.push({ id: "top10", title: "Top 10 in your library", kind: "top10", items: cards(top.slice(0, 10)) });
  }

  // "Because you watched": genre neighbours of the most recent title.
  const last = progressRows.map((r) => byId.get(r.titleId)).find(Boolean);
  if (last) {
    const similar = all.filter((t) => t.id !== last.id && t.genres.some((g) => last.genres.includes(g)));
    if (similar.length >= 2)
      rows.push({ id: "because", title: `Because you watched ${last.name}`, items: cards(similar) });
  }

  const local = all.filter((t) => t.source === "local");
  if (local.length >= 2) rows.push({ id: "local", title: "On this Mac", items: cards(local) });

  const archive = all.filter((t) => t.source === "archive");
  if (archive.length >= 2)
    rows.push({ id: "archive", title: "Classics from the Internet Archive", items: cards(archive) });

  const unwatchedIds = new Set(all.map((t) => t.id));
  progressRows.forEach((r) => unwatchedIds.delete(r.titleId));
  const unwatched = all.filter((t) => unwatchedIds.has(t.id));
  if (unwatched.length >= 3 && unwatched.length < all.length)
    rows.push({ id: "unwatched", title: "Not seen yet", items: cards(unwatched) });

  const short = all.filter((t) => t.durationSec > 0 && t.durationSec <= 30 * 60);
  if (short.length >= 2)
    rows.push({
      id: "quick",
      title: "Short on time",
      items: cards(short.sort((a, b) => a.durationSec - b.durationSec)),
    });

  const genreCounts = new Map<string, number>();
  all.forEach((t) => t.genres.forEach((g) => genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1)));
  [...genreCounts.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .forEach(([genre]) =>
      rows.push({
        id: `genre-${genre}`,
        title: genreRowTitle(genre),
        items: cards(all.filter((t) => t.genres.includes(genre))),
      }),
    );

  return {
    billboard: pickBillboard(all),
    rows: rows.filter((r) => r.items.length > 0),
    myListIds: listRows.map((r) => r.titleId),
  };
}

function genreRowTitle(genre: string) {
  const names: Record<string, string> = {
    Animation: "Animated worlds",
    Comedy: "Feel-good comedies",
    Fantasy: "Myths and magic",
    "Science fiction": "Sci-fi and beyond",
    Family: "Watch together",
    Drama: "Dramas worth the time",
    Horror: "Lights off",
    Thriller: "Edge of your seat",
    Documentary: "True stories",
    Romance: "Love stories",
    Crime: "Crime and punishment",
  };
  return names[genre] ?? genre;
}

/** Rotates through featured titles, one per day. */
function pickBillboard(all: Title[]) {
  const withArt = all.filter((t) => t.backdropUrl);
  const featured = withArt.filter((t) => t.featured);
  const pool = featured.length ? featured : withArt.length ? withArt : all;
  if (!pool.length) return null;
  const day = Math.floor(Date.now() / 86_400_000);
  return toCard(pool[day % pool.length]);
}

export async function myListIdsFor(profileId: string) {
  const rows = await db.select({ id: myList.titleId }).from(myList).where(eq(myList.profileId, profileId));
  return rows.map((r) => r.id);
}

export async function progressFor(profileId: string, titleId: string) {
  const [row] = await db
    .select()
    .from(watchProgress)
    .where(and(eq(watchProgress.profileId, profileId), eq(watchProgress.titleId, titleId)));
  return row ?? null;
}
