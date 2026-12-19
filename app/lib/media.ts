// Shared (server + client) helpers that turn a title into playable URLs.

export type TitleCard = {
  id: string;
  name: string;
  year: number;
  maturity: string;
  durationSec: number;
  genres: string[];
  directors: string[];
  cast: string[];
  logline: string;
  synopsis: string;
  credit: string;
  backdrop: string;
  /** Video URL: a direct file, an HLS (.m3u8) stream, or /api/media/… for local files */
  src: string | null;
  /** "{t}" is replaced with seconds; null when no frame previews exist */
  frameTemplate: string | null;
  previewAtSec: number;
};

type MediaFields = {
  id: string;
  source: string;
  videoUrl: string | null;
  backdropUrl: string;
  frameUrlTemplate: string | null;
};

/** Local files are streamed by Interval's own server; everything else plays from its URL. */
export function streamSrc(t: MediaFields) {
  if (t.source === "local") return `/api/media/${encodeURIComponent(t.id)}`;
  return t.videoUrl || null;
}

export function backdropSrc(t: MediaFields) {
  return t.backdropUrl;
}

export function frameTemplate(t: MediaFields) {
  return t.frameUrlTemplate;
}

export function frameAt(template: string, seconds: number) {
  // Snap to 5s so scrubbing reuses cached images.
  return template.replace("{t}", String(Math.max(1, Math.round(seconds / 5) * 5)));
}

export function formatRuntime(sec: number) {
  if (!sec) return "";
  if (sec < 120) return `${Math.round(sec)}s`;
  const m = Math.round(sec / 60);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
}

export function formatClock(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const mm = h ? String(m).padStart(2, "0") : String(m);
  return `${h ? `${h}:` : ""}${mm}:${String(s).padStart(2, "0")}`;
}

/** Ratings shown on Kids profiles (UK, US film and US TV systems). Unrated titles are hidden. */
export const KIDS_RATINGS = ["U", "G", "PG", "TV-Y", "TV-Y7", "TV-G", "TV-PG"];
