"use server";

import { stat } from "node:fs/promises";
import path from "node:path";
import { and, eq, inArray, isNull, like, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "../db";
import { title } from "../db/schema";
import { SAMPLE_IDS } from "../db/seed";
import { requireOwner } from "../dal";
import { archiveItem } from "../archive";
import { slugify } from "../filename";
import { scanLibrary, type ScanResult } from "../library";
import { getLibraryFolders, getTmdbKey, setLibraryFolders, setSetting } from "../settings";
import { findMovie, movieDetails, testTmdbKey } from "../tmdb";

export type ActionResult = { ok?: string; error?: string } | undefined;

const refresh = () => revalidatePath("/", "layout");

// ---- folders ----

export async function addFolders(paths: string[]): Promise<ActionResult> {
  await requireOwner();
  const folders = await getLibraryFolders();
  for (const raw of paths) {
    const p = path.resolve(raw.trim().replace(/^~(?=$|\/)/, process.env.HOME ?? "~"));
    const info = await stat(p).catch(() => null);
    if (!info?.isDirectory()) return { error: `“${raw}” isn't a folder Interval can open.` };
    if (!folders.includes(p)) folders.push(p);
  }
  await setLibraryFolders(folders);
  const result = await scanLibrary();
  refresh();
  return { ok: describeScan(result) };
}

export async function addFolderFromForm(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const p = String(form.get("folder") ?? "").trim();
  if (!p) return { error: "Type the full path of a folder, e.g. /Users/you/Movies" };
  return addFolders([p]);
}

export async function removeFolder(folder: string): Promise<ActionResult> {
  await requireOwner();
  await setLibraryFolders((await getLibraryFolders()).filter((f) => f !== folder));
  // Hide (don't delete) its titles so lists and progress come back if it's re-added.
  await db
    .update(title)
    .set({ status: "missing", updatedAt: new Date() })
    .where(and(eq(title.source, "local"), like(title.localPath, `${folder.replace(/[%_\\]/g, "\\$&")}${path.sep}%`)));
  refresh();
  return { ok: "Folder removed. Its films are hidden until you add it again." };
}

export async function rescan(): Promise<ActionResult> {
  await requireOwner();
  const result = await scanLibrary();
  refresh();
  return { ok: describeScan(result) };
}

function describeScan(r: ScanResult) {
  if (!r.folders) return "No folders to scan yet.";
  const parts = [`${r.found} video file${r.found === 1 ? "" : "s"} found`];
  if (r.added.length) parts.push(`${r.added.length} new`);
  if (r.restored) parts.push(`${r.restored} back again`);
  if (r.missing) parts.push(`${r.missing} gone missing`);
  let msg = parts.join(", ") + ".";
  if (r.unreadable.length)
    msg += ` Couldn't read ${r.unreadable.length} folder${r.unreadable.length === 1 ? "" : "s"} (unplugged drive, or macOS needs permission).`;
  return msg;
}

// ---- TMDB ----

export async function saveTmdbKey(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireOwner();
  const key = String(form.get("tmdbKey") ?? "").trim();
  if (!key) {
    await setSetting("tmdbKey", null);
    return { ok: "TMDB key removed." };
  }
  try {
    await testTmdbKey(key);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't reach TMDB." };
  }
  await setSetting("tmdbKey", key);
  return { ok: "Key works. Use “Fetch details” in Library to fill in posters and info." };
}

/** Fills in a title's details and artwork from TMDB. */
export async function enrichTitle(id: string, tmdbId?: number): Promise<ActionResult> {
  await requireOwner();
  const key = await getTmdbKey();
  if (!key) return { error: "Add a TMDB key in Settings first." };
  const [t] = await db.select().from(title).where(eq(title.id, id));
  if (!t) return { error: "Title not found." };

  try {
    const match = tmdbId ?? (await findMovie(key, t.name, t.year));
    if (!match) return { error: `TMDB has no match for “${t.name}” (${t.year}). Fix the title or year and try again.` };
    const d = await movieDetails(key, match);
    await db
      .update(title)
      .set({
        tmdbId: d.tmdbId,
        name: d.name,
        year: d.year ?? t.year,
        durationSec: t.durationSec || d.durationSec,
        maturity: d.maturity || t.maturity,
        genres: d.genres.length ? d.genres : t.genres,
        directors: d.directors.length ? d.directors : t.directors,
        cast: d.cast.length ? d.cast : t.cast,
        synopsis: d.synopsis || t.synopsis,
        logline: d.logline || t.logline,
        backdropUrl: d.backdropUrl || t.backdropUrl,
        previewAtSec: t.previewAtSec || Math.round((t.durationSec || d.durationSec) * 0.12),
        updatedAt: new Date(),
      })
      .where(eq(title.id, id));
  } catch (e) {
    return { error: e instanceof Error ? e.message : "TMDB lookup failed." };
  }
  refresh();
  return { ok: "Details updated from TMDB." };
}

/** Looks up every title that hasn't been matched to TMDB yet. */
export async function enrichAll(): Promise<ActionResult> {
  await requireOwner();
  if (!(await getTmdbKey())) return { error: "Add a TMDB key in Settings first." };
  const todo = await db
    .select({ id: title.id })
    .from(title)
    .where(and(isNull(title.tmdbId), or(eq(title.source, "local"), eq(title.source, "archive"))));
  let done = 0;
  const failed: string[] = [];
  for (const t of todo) {
    const r = await enrichTitle(t.id);
    if (r?.ok) done++;
    else failed.push(t.id);
  }
  refresh();
  if (!todo.length) return { ok: "Everything already has details." };
  return {
    ok: `Updated ${done} of ${todo.length}.` + (failed.length ? ` No match for: ${failed.join(", ")}.` : ""),
  };
}

// ---- Internet Archive ----

export async function addFromArchive(identifier: string): Promise<ActionResult & { id?: string }> {
  await requireOwner();
  const [existing] = await db.select({ id: title.id }).from(title).where(eq(title.archiveId, identifier));
  if (existing) return { ok: "Already in your library.", id: existing.id };

  let item;
  try {
    item = await archiveItem(identifier);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't load that item." };
  }

  const base = slugify(item.year ? `${item.name} ${item.year}` : item.name);
  const taken = new Set((await db.select({ id: title.id }).from(title)).map((t) => t.id));
  let id = base;
  for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;

  const publicDomain = /publicdomain|\/zero\//i.test(item.licenseUrl);
  await db.insert(title).values({
    id,
    name: item.name,
    year: item.year ?? 1900,
    durationSec: item.durationSec,
    genres: item.genres,
    directors: item.directors,
    synopsis: item.synopsis,
    logline: item.synopsis.match(/^.{20,140}?[.!?](\s|$)/)?.[0]?.trim() ?? "",
    credit: `${publicDomain ? "Public domain" : "Openly available"} · Internet Archive`,
    source: "archive",
    archiveId: identifier,
    videoUrl: item.videoUrl,
    previewAtSec: Math.round(item.durationSec * 0.12),
    status: "ready",
  });

  if (await getTmdbKey()) await enrichTitle(id);
  refresh();
  return { ok: `Added “${item.name}”.`, id };
}

// ---- housekeeping ----

export async function removeSamples(): Promise<ActionResult> {
  await requireOwner();
  await db.delete(title).where(inArray(title.id, SAMPLE_IDS));
  refresh();
  return { ok: "Sample films removed." };
}
