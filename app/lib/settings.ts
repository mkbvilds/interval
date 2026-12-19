import "server-only";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { setting } from "./db/schema";
import { env } from "./env";

// Settings live in the database (not .env) so they can be changed from the
// Settings screen of the packaged Mac app.

export async function getSetting(key: string) {
  const [row] = await db.select().from(setting).where(eq(setting.key, key));
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string | null) {
  if (value === null) {
    await db.delete(setting).where(eq(setting.key, key));
    return;
  }
  await db
    .insert(setting)
    .values({ key, value })
    .onConflictDoUpdate({ target: setting.key, set: { value } });
}

export async function getLibraryFolders(): Promise<string[]> {
  const raw = await getSetting("libraryFolders");
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export async function setLibraryFolders(folders: string[]) {
  await setSetting("libraryFolders", JSON.stringify([...new Set(folders)]));
}

/** Files removed from the library on purpose, so a rescan doesn't add them back. */
export async function getIgnoredPaths(): Promise<string[]> {
  try {
    const v = JSON.parse((await getSetting("ignoredPaths")) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export async function ignorePath(p: string) {
  const list = await getIgnoredPaths();
  if (!list.includes(p)) await setSetting("ignoredPaths", JSON.stringify([...list, p]));
}

/** The TMDB key saved in Settings, falling back to TMDB_API_KEY. */
export async function getTmdbKey() {
  return (await getSetting("tmdbKey")) || env.tmdbKey || null;
}
