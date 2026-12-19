// Turns a movie file name into a title and year, e.g.
//   "The.Third.Man.1949.1080p.BluRay.x264-GRP.mkv" -> { name: "The Third Man", year: 1949 }
//   "Metropolis (1927)/movie.mp4"                  -> { name: "Metropolis", year: 1927 }

const JUNK =
  /\b(2160p|1080p|720p|576p|480p|4k|uhd|hdr10?|dv|blu-?ray|bdrip|brrip|web-?dl|web-?rip|webrip|hdtv|dvdrip|dvd|remux|x26[45]|h\.?26[45]|hevc|avc|aac|ac3|dts|ddp?5\.1|atmos|10bit|proper|repack|extended|unrated|remastered|criterion|imax|multi|subs?|dubbed|yts|yify|rarbg)\b.*$/i;

const GENERIC = /^(movie|film|video|main|feature|title_?t?\d*|vts_\d+_\d+)$/i;

export type Parsed = { name: string; year: number | null };

export function parseMovieName(filePath: string): Parsed {
  const parts = filePath.split(/[\\/]/).filter(Boolean);
  const file = (parts.pop() ?? "").replace(/\.[a-z0-9]{2,4}$/i, "");
  const parent = parts.pop() ?? "";

  const fromFile = parse(file);
  // Generic file names ("movie.mp4") or no year: the folder name usually knows better.
  if (parent && (GENERIC.test(file.trim()) || !fromFile.year)) {
    const fromParent = parse(parent);
    if (fromParent.year && fromParent.name) return fromParent;
  }
  return fromFile.name ? fromFile : { name: file || "Untitled", year: null };
}

function parse(raw: string): Parsed {
  let s = raw.replace(/\[[^\]]*\]/g, " ").replace(/[._]+/g, " ").replace(/\s+/g, " ").trim();

  // The last plausible year wins: "2001 A Space Odyssey 1968" -> 1968.
  const years = [...s.matchAll(/(?:^|[\s(\-])((?:19|20)\d{2})(?=$|[\s)\-])/g)];
  const last = years.at(-1);
  let year: number | null = null;
  if (last && last.index! > 0) {
    const y = Number(last[1]);
    if (y >= 1888 && y <= new Date().getFullYear() + 1) {
      year = y;
      s = s.slice(0, last.index).trim();
    }
  }

  s = s.replace(JUNK, "").replace(/[(\-\s]+$/, "").replace(/^[\s\-]+/, "").trim();
  return { name: titleCase(s), year };
}

function titleCase(s: string) {
  // Only fix all-lowercase names; leave "eXistenZ" and "WALL·E" alone.
  if (s !== s.toLowerCase()) return s;
  const small = new Set(["a", "an", "and", "at", "but", "by", "for", "in", "of", "on", "or", "the", "to", "vs"]);
  return s
    .toLowerCase()
    .split(" ")
    .map((w, i) => (i > 0 && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

export function slugify(s: string) {
  return (
    s
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "film"
  );
}
