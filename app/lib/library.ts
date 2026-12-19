import "server-only";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { eq, inArray } from "drizzle-orm";
import { db } from "./db";
import { title } from "./db/schema";
import { parseMovieName, slugify } from "./filename";
import { getIgnoredPaths, getLibraryFolders } from "./settings";

// Scans the folders chosen in Settings for movie files and keeps the catalog
// in step: new files become titles, removed files are hidden (never deleted,
// so progress and lists survive a disconnected drive).

export const VIDEO_EXTENSIONS = new Set([".mp4", ".m4v", ".mov", ".mkv", ".webm"]);
const MAX_DEPTH = 6;
const MIN_BYTES = 30 * 1024 * 1024; // skip samples and trailers

export type ScanResult = {
  folders: number;
  found: number;
  added: string[];
  restored: number;
  missing: number;
  unreadable: string[];
};

async function walk(dir: string, depth: number, out: string[], unreadable: string[]) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    unreadable.push(dir);
    return;
  }
  for (const e of entries) {
    if (e.name.startsWith(".")) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (depth < MAX_DEPTH && !/^(extras|featurettes|behind the scenes|trailers|samples?)$/i.test(e.name))
        await walk(full, depth + 1, out, unreadable);
    } else if (e.isFile() && VIDEO_EXTENSIONS.has(path.extname(e.name).toLowerCase())) {
      if (/(^|[\s._-])(sample|trailer)([\s._-]|$)/i.test(e.name)) continue;
      out.push(full);
    }
  }
}

export async function scanLibrary(): Promise<ScanResult> {
  const folders = await getLibraryFolders();
  const files: string[] = [];
  const unreadable: string[] = [];
  for (const f of folders) await walk(f, 0, files, unreadable);
  const ignored = new Set(await getIgnoredPaths());

  const existing = await db
    .select({ id: title.id, localPath: title.localPath, status: title.status })
    .from(title)
    .where(eq(title.source, "local"));
  const byPath = new Map(existing.map((t) => [t.localPath, t]));
  const taken = new Set((await db.select({ id: title.id }).from(title)).map((t) => t.id));

  const added: string[] = [];
  let restored = 0;
  const seen = new Set<string>();

  for (const file of files) {
    seen.add(file);
    if (ignored.has(file)) continue;
    const known = byPath.get(file);
    if (known) {
      if (known.status === "missing") {
        await db.update(title).set({ status: "ready", updatedAt: new Date() }).where(eq(title.id, known.id));
        restored++;
      }
      continue;
    }
    const info = await stat(file).catch(() => null);
    if (!info || info.size < MIN_BYTES) continue;

    const { name, year } = parseMovieName(file);
    const base = slugify(year ? `${name} ${year}` : name);
    let id = base;
    for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
    taken.add(id);

    await db.insert(title).values({
      id,
      name,
      year: year ?? info.mtime.getFullYear(),
      source: "local",
      localPath: file,
      status: "ready",
      previewAtSec: 0, // set when artwork is made
      credit: "From your library",
    });
    added.push(id);
  }

  // Files that have gone (deleted, renamed, or the drive is unplugged).
  // Only judge files inside folders we could actually read this time.
  const readable = folders.filter((f) => !unreadable.includes(f));
  const gone = existing.filter(
    (t) =>
      t.status !== "missing" &&
      t.localPath &&
      !seen.has(t.localPath) &&
      readable.some((f) => t.localPath!.startsWith(f + path.sep)),
  );
  if (gone.length)
    await db
      .update(title)
      .set({ status: "missing", updatedAt: new Date() })
      .where(inArray(title.id, gone.map((t) => t.id)));

  return { folders: folders.length, found: files.length, added, restored, missing: gone.length, unreadable };
}
