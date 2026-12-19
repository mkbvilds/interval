import "server-only";

// Internet Archive moving-image collections. Most items in these collections
// are public domain or openly licensed; each item's page states its rights.

export const ARCHIVE_COLLECTIONS = [
  { id: "feature_films", name: "Feature films" },
  { id: "Film_Noir", name: "Film noir" },
  { id: "SciFi_Horror", name: "Sci-fi and horror" },
  { id: "silent_films", name: "Silent films" },
  { id: "classic_cartoons", name: "Vintage cartoons" },
] as const;

export type ArchiveHit = {
  identifier: string;
  title: string;
  year: number | null;
  description: string;
  downloads: number;
  thumb: string;
};

type Doc = {
  identifier: string;
  title?: string | string[];
  year?: string | number;
  date?: string;
  description?: string | string[];
  downloads?: number;
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function stripHtml(s: string) {
  return s
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function searchArchive(opts: { q?: string; collection?: string; page?: number }) {
  const collection = ARCHIVE_COLLECTIONS.some((c) => c.id === opts.collection) ? opts.collection! : "feature_films";
  const words = (opts.q ?? "").replace(/[^\p{L}\p{N}\s'-]/gu, " ").trim();
  const query = [`collection:${collection}`, "mediatype:movies", words && `title:(${words})`]
    .filter(Boolean)
    .join(" AND ");

  const u = new URL("https://archive.org/advancedsearch.php");
  u.searchParams.set("q", query);
  for (const f of ["identifier", "title", "year", "date", "description", "downloads"]) u.searchParams.append("fl[]", f);
  u.searchParams.append("sort[]", "downloads desc");
  u.searchParams.set("rows", "36");
  u.searchParams.set("page", String(opts.page ?? 1));
  u.searchParams.set("output", "json");

  const res = await fetch(u, { signal: AbortSignal.timeout(20_000), next: { revalidate: 3600 } });
  if (!res.ok) throw new Error(`Internet Archive search failed (${res.status})`);
  const json = (await res.json()) as { response: { numFound: number; docs: Doc[] } };

  return {
    total: json.response.numFound,
    hits: json.response.docs.map(
      (d): ArchiveHit => ({
        identifier: d.identifier,
        title: one(d.title) || d.identifier,
        year: Number(d.year) || Number(String(d.date ?? "").slice(0, 4)) || null,
        description: stripHtml(one(d.description)).slice(0, 220),
        downloads: d.downloads ?? 0,
        thumb: `https://archive.org/services/img/${encodeURIComponent(d.identifier)}`,
      }),
    ),
  };
}

const GENRES: Record<string, string> = Object.fromEntries(
  [
    ["Action"], ["Adventure"], ["Animation", "animated", "cartoon", "cartoons"], ["Comedy", "comedies"],
    ["Crime"], ["Documentary", "documentaries"], ["Drama", "dramas"], ["Family"], ["Fantasy"],
    ["Film noir", "noir", "film_noir"], ["Horror"], ["Musical", "musicals"], ["Mystery"], ["Romance"],
    ["Science fiction", "sci-fi", "scifi", "science-fiction"], ["Silent", "silent film", "silent films"],
    ["Thriller", "thrillers"], ["War"], ["Western", "westerns"],
  ].flatMap(([name, ...aliases]) => [name, ...aliases].map((a) => [a.toLowerCase(), name])),
);

type FileEntry = { name: string; format?: string; size?: string; length?: string; height?: string; source?: string };
type Metadata = {
  metadata?: {
    title?: string | string[];
    year?: string;
    date?: string;
    description?: string | string[];
    creator?: string | string[];
    director?: string | string[];
    runtime?: string;
    licenseurl?: string;
    subject?: string | string[];
  };
  files?: FileEntry[];
};

function parseRuntime(s?: string) {
  if (!s) return 0;
  const parts = s.split(":").map(Number);
  if (parts.some(Number.isNaN)) {
    const m = s.match(/(\d+)\s*min/i);
    return m ? Number(m[1]) * 60 : 0;
  }
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

/** Item details and the best browser-playable video file. */
export async function archiveItem(identifier: string) {
  if (!/^[A-Za-z0-9._-]+$/.test(identifier)) throw new Error("Invalid Internet Archive identifier");
  const res = await fetch(`https://archive.org/metadata/${identifier}`, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Internet Archive lookup failed (${res.status})`);
  const data = (await res.json()) as Metadata;
  const m = data.metadata;
  if (!m) throw new Error("That item doesn't exist on the Internet Archive.");

  // Prefer the best H.264 MP4 up to 1080p; the "512Kb" derivative is the fallback.
  const videos = (data.files ?? []).filter((f) => /\.(mp4|m4v|webm)$/i.test(f.name));
  const score = (f: FileEntry) => {
    const h = Number(f.height) || 0;
    const tier = /512Kb/i.test(f.format ?? "") ? 0 : f.format === "h.264" || f.format === "MPEG4" || f.format === "h.264 IA" ? 2 : 1;
    return tier * 10_000 + (h <= 1080 ? h : 1080 - (h - 1080));
  };
  const best = videos.sort((a, b) => score(b) - score(a))[0];
  if (!best) throw new Error("This item has no video the app can play (no MP4 or WebM file).");

  const year = Number(m.year) || Number(String(m.date ?? "").slice(0, 4)) || null;
  // Subjects are free-form tags ("Bram Stoker", "vampires"); keep only real genres.
  const subjects = (Array.isArray(m.subject) ? m.subject : [m.subject ?? ""])
    .flatMap((s) => s.split(/[;,]/))
    .map((s) => GENRES[s.trim().toLowerCase()])
    .filter((g): g is string => Boolean(g));
  const director = one(m.director) || "";

  return {
    identifier,
    name: one(m.title) || identifier,
    year,
    synopsis: stripHtml(one(m.description)).slice(0, 2000),
    directors: director ? [director] : [],
    genres: [...new Set(subjects)].slice(0, 3),
    durationSec: Math.round(Number(best.length) || parseRuntime(m.runtime)),
    videoUrl: `https://archive.org/download/${identifier}/${best.name.split("/").map(encodeURIComponent).join("/")}`,
    licenseUrl: m.licenseurl ?? "",
    pageUrl: `https://archive.org/details/${identifier}`,
  };
}
