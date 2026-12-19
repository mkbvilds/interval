import "server-only";

// The Movie Database: free metadata and artwork for any film.
// Get a key at https://www.themoviedb.org/settings/api ("API Read Access
// Token" or the shorter "API Key"; both work).

const API = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p";

type SearchHit = { id: number; title: string; release_date?: string; popularity: number };

type Details = {
  id: number;
  title: string;
  release_date?: string;
  runtime?: number;
  overview?: string;
  tagline?: string;
  backdrop_path?: string | null;
  genres?: { name: string }[];
  credits?: {
    cast?: { name: string; order: number }[];
    crew?: { name: string; job: string }[];
  };
  release_dates?: {
    results: { iso_3166_1: string; release_dates: { certification: string; type: number }[] }[];
  };
  images?: { backdrops?: { file_path: string; iso_639_1: string | null; vote_average: number }[] };
};

async function get<T>(key: string, url: string, params: Record<string, string> = {}): Promise<T> {
  const bearer = key.startsWith("eyJ"); // v4 read access token
  const u = new URL(API + url);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  if (!bearer) u.searchParams.set("api_key", key);
  const res = await fetch(u, {
    headers: bearer ? { Authorization: `Bearer ${key}`, accept: "application/json" } : { accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
  });
  if (res.status === 401) throw new Error("TMDB rejected the key. Check it in Settings.");
  if (!res.ok) throw new Error(`TMDB error ${res.status}`);
  return res.json() as Promise<T>;
}

export async function testTmdbKey(key: string) {
  await get(key, "/configuration");
}

export async function findMovie(key: string, name: string, year: number | null) {
  const search = (y?: number) =>
    get<{ results: SearchHit[] }>(key, "/search/movie", {
      query: name,
      include_adult: "false",
      ...(y ? { year: String(y) } : {}),
    });
  let { results } = await search(year ?? undefined);
  // Years in file names are often off by one (festival vs release year).
  if (!results.length && year) ({ results } = await search());
  if (!results.length) return null;
  if (year) {
    const close = results.find((r) => Math.abs(Number(r.release_date?.slice(0, 4)) - year) <= 1);
    if (close) return close.id;
  }
  return results[0].id;
}

/** Everything Interval shows for a title, in Interval's shape. */
export async function movieDetails(key: string, id: number) {
  const d = await get<Details>(key, `/movie/${id}`, {
    append_to_response: "credits,release_dates,images",
    include_image_language: "null,en",
  });

  const certs = d.release_dates?.results ?? [];
  const pick = (country: string) =>
    certs
      .find((r) => r.iso_3166_1 === country)
      ?.release_dates.map((x) => x.certification)
      .find(Boolean);
  const maturity = pick("US") ?? pick("GB") ?? "";

  // Text-free backdrops look best under the billboard text.
  const backdrops = d.images?.backdrops ?? [];
  const clean = backdrops.filter((b) => b.iso_639_1 === null).sort((a, b) => b.vote_average - a.vote_average)[0];
  const backdropPath = clean?.file_path ?? d.backdrop_path;

  const overview = d.overview?.trim() ?? "";
  const firstSentence = overview.match(/^.{20,140}?[.!?](\s|$)/)?.[0]?.trim();

  return {
    tmdbId: d.id,
    name: d.title,
    year: Number(d.release_date?.slice(0, 4)) || null,
    durationSec: d.runtime ? d.runtime * 60 : 0,
    maturity,
    genres: (d.genres ?? []).map((g) => (g.name === "Science Fiction" ? "Science fiction" : g.name)),
    directors: (d.credits?.crew ?? []).filter((c) => c.job === "Director").map((c) => c.name),
    cast: (d.credits?.cast ?? [])
      .sort((a, b) => a.order - b.order)
      .slice(0, 6)
      .map((c) => c.name),
    synopsis: overview,
    logline: (d.tagline?.trim() || firstSentence || "").slice(0, 140),
    backdropUrl: backdropPath ? `${IMG}/w1280${backdropPath}` : "",
  };
}
