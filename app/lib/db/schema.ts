import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/** The one person who owns this copy of Interval. There is only ever one row. */
export const owner = pgTable("owner", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Small key/value store for things edited in Settings (folders, TMDB key). */
export const setting = pgTable("setting", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

/** A film. The id is a URL slug, e.g. "tears-of-steel". */
export const title = pgTable(
  "title",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    year: integer("year").notNull(),
    /** Age rating shown on the badge, as given: "PG", "12", "R", "TV-MA", ... Empty when unknown. */
    maturity: text("maturity").notNull().default(""),
    durationSec: integer("duration_sec").notNull().default(0),
    genres: text("genres").array().notNull().default([]),
    directors: text("directors").array().notNull().default([]),
    cast: text("cast").array().notNull().default([]),
    logline: text("logline").notNull().default(""),
    synopsis: text("synopsis").notNull().default(""),
    credit: text("credit").notNull().default(""),

    /** Wide still used for cards, the billboard and the details view. */
    backdropUrl: text("backdrop_url").notNull().default(""),
    /** Optional template for seek-bar previews; "{t}" is replaced by seconds. */
    frameUrlTemplate: text("frame_url_template"),
    /** Second to start the muted preview at (billboard and hover cards). */
    previewAtSec: integer("preview_at_sec").notNull().default(30),

    /** local: a file on this Mac · archive: Internet Archive · web: any direct video URL */
    source: text("source").notNull().default("web"),
    /** Absolute path of the file, for local titles. */
    localPath: text("local_path").unique(),
    /** Direct .mp4/.webm/.m3u8 URL, for archive and web titles. */
    videoUrl: text("video_url"),
    archiveId: text("archive_id"),
    tmdbId: integer("tmdb_id"),

    /** draft: hidden · ready: live · missing: the local file has gone */
    status: text("status").notNull().default("ready"),
    featured: boolean("featured").notNull().default(false),
    /** Ordering weight for "Top 10" while there's little viewing data. */
    boost: real("boost").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("title_status_idx").on(t.status)],
);

/** Profiles, so a partner or kids get their own list and history. */
export const profile = pgTable("profile", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  avatar: integer("avatar").notNull().default(0),
  isKids: boolean("is_kids").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const myList = pgTable(
  "my_list",
  {
    profileId: text("profile_id")
      .notNull()
      .references(() => profile.id, { onDelete: "cascade" }),
    titleId: text("title_id")
      .notNull()
      .references(() => title.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.profileId, t.titleId] })],
);

export const watchProgress = pgTable(
  "watch_progress",
  {
    profileId: text("profile_id")
      .notNull()
      .references(() => profile.id, { onDelete: "cascade" }),
    titleId: text("title_id")
      .notNull()
      .references(() => title.id, { onDelete: "cascade" }),
    positionSec: real("position_sec").notNull().default(0),
    durationSec: real("duration_sec").notNull().default(0),
    completed: boolean("completed").notNull().default(false),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.profileId, t.titleId] }),
    index("progress_updated_idx").on(t.updatedAt),
  ],
);

export type Title = typeof title.$inferSelect;
export type Profile = typeof profile.$inferSelect;
export type Owner = typeof owner.$inferSelect;
