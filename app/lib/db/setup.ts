import "server-only";
import path from "node:path";
import { eq } from "drizzle-orm";
import { env } from "../env";
import { db } from "./index";
import { setting, title } from "./schema";
import { seedTitles } from "./seed";

// Applies migrations (and adds the sample films on first run) once per process.
// Called from instrumentation.ts at server start and defensively before
// database work, so a fresh database is always ready.

const g = globalThis as unknown as { __dbReady?: Promise<void> };

export function ensureDb() {
  g.__dbReady ??= setup().catch((err) => {
    g.__dbReady = undefined;
    throw err;
  });
  return g.__dbReady;
}

async function setup() {
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  if (env.databaseUrl) {
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    await migrate(db, { migrationsFolder });
  } else {
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await migrate(db as any, { migrationsFolder });
  }

  // Add the sample films once, on a brand-new database only.
  const [seeded] = await db.select().from(setting).where(eq(setting.key, "seeded"));
  if (!seeded) {
    await db.insert(title).values(seedTitles).onConflictDoNothing();
    await db.insert(setting).values({ key: "seeded", value: new Date().toISOString() });
  }
}
