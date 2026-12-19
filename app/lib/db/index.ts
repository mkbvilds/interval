import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { env } from "../env";
import * as schema from "./schema";

// By default an embedded Postgres (PGlite) keeps everything in the data
// folder (see env.dataDir), so the app needs no database server. Set
// DATABASE_URL to use a normal Postgres instead.

function create() {
  if (env.databaseUrl) {
    return drizzlePostgres(env.databaseUrl, { schema });
  }
  const dir = path.join(env.dataDir, "pglite");
  mkdirSync(dir, { recursive: true });
  return drizzlePglite(dir, { schema }) as unknown as ReturnType<typeof drizzlePostgres<typeof schema>>;
}

type DB = ReturnType<typeof create>;

// Connect lazily on first use (never at import, so builds don't open the
// database) and reuse one connection across hot reloads.
const g = globalThis as unknown as { __db?: DB };
function instance(): DB {
  g.__db ??= create();
  return g.__db;
}

export const db = new Proxy({} as DB, {
  get(_target, prop) {
    const real = instance();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

/** Closes the database cleanly (used by the Mac app before it quits). */
export async function closeDb() {
  const real = g.__db as unknown as { $client?: { close?: () => Promise<void>; end?: () => Promise<void> } } | undefined;
  if (!real) return;
  g.__db = undefined;
  await (real.$client?.close?.() ?? real.$client?.end?.());
}

export { schema };
