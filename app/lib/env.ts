import "server-only";
import path from "node:path";

// Interval is a private, single-owner app. Nothing here is required: with no
// environment at all it stores everything in ./.data next to the app. The Mac
// app sets INTERVAL_DATA_DIR to ~/Library/Application Support/Interval/data.

const e = process.env;

export const env = {
  /** Where the database, artwork and other app data live. */
  dataDir: e.INTERVAL_DATA_DIR || path.join(process.cwd(), ".data"),
  /** Optional: use an external Postgres instead of the embedded one. */
  databaseUrl: e.DATABASE_URL,
  /** Optional TMDB key from the environment. Can also be saved in Settings. */
  tmdbKey: e.TMDB_API_KEY,
  /** Set by the Mac app. */
  desktop: e.INTERVAL_DESKTOP === "1",
  /** Extra hostnames allowed to reach the server (comma separated), e.g. a LAN name. */
  allowedHosts: (e.INTERVAL_ALLOWED_HOSTS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
};
