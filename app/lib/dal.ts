import "server-only";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import { owner, profile } from "./db/schema";
import { ensureDb } from "./db/setup";

// Data Access Layer. Interval is private: there is no sign-in, just the one
// owner set up on first launch, and profiles under them. The server only
// listens on this machine (see proxy.ts).

export const PROFILE_COOKIE = "interval_profile";

export const getOwner = cache(async () => {
  await connection(); // per-request: never touch the database at build time
  await ensureDb();
  const [row] = await db.select().from(owner).limit(1);
  return row ?? null;
});

/** The owner, or a redirect to first-run setup. */
export async function requireOwner() {
  const o = await getOwner();
  if (!o) redirect("/setup");
  return o;
}

export const getProfiles = cache(async () => {
  await ensureDb();
  return db.select().from(profile).orderBy(profile.createdAt);
});

/**
 * The profile picked with "Who's watching?". With a single profile there's
 * nothing to pick, so it's used automatically.
 */
export const getActiveProfile = cache(async () => {
  const profiles = await getProfiles();
  const id = (await cookies()).get(PROFILE_COOKIE)?.value;
  const picked = profiles.find((p) => p.id === id);
  if (picked) return picked;
  return profiles.length === 1 ? profiles[0] : null;
});

/** Set up and a profile chosen. Use on every viewing page. */
export async function requireViewer() {
  const o = await requireOwner();
  const active = await getActiveProfile();
  if (!active) redirect("/profiles");
  return { owner: o, profile: active };
}

export async function getProfile(id: string) {
  const [row] = await db.select().from(profile).where(eq(profile.id, id));
  return row ?? null;
}
