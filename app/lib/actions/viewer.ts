"use server";

import { and, count, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "../db";
import { myList, owner, profile, watchProgress } from "../db/schema";
import { PROFILE_COOKIE, getActiveProfile, getOwner, getProfile, requireOwner } from "../dal";
import { upsertProgress } from "../progress";

const MAX_PROFILES = 5;

async function rememberProfile(id: string) {
  (await cookies()).set(PROFILE_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

// ---- first run ----

const setupInput = z.object({
  name: z.string().trim().min(1, "Enter your name").max(60),
  email: z.email("Enter a valid email address").trim().toLowerCase(),
});

export type SetupState = { error?: string } | undefined;

export async function completeSetup(_prev: SetupState, form: FormData): Promise<SetupState> {
  if (await getOwner()) redirect("/browse");
  const parsed = setupInput.safeParse({ name: form.get("name"), email: form.get("email") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const id = crypto.randomUUID();
  await db.insert(owner).values({ id: crypto.randomUUID(), ...parsed.data });
  await db.insert(profile).values({
    id,
    name: parsed.data.name.split(" ")[0].slice(0, 20),
    avatar: 0,
  });
  await rememberProfile(id);
  redirect("/browse");
}

export async function saveOwner(_prev: SetupState, form: FormData): Promise<SetupState & { saved?: boolean }> {
  const o = await requireOwner();
  const parsed = setupInput.safeParse({ name: form.get("name"), email: form.get("email") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.update(owner).set(parsed.data).where(eq(owner.id, o.id));
  return { saved: true };
}

// ---- profiles ----

export async function selectProfile(id: string) {
  await requireOwner();
  if (!(await getProfile(id))) return;
  await rememberProfile(id);
  redirect("/browse");
}

const profileInput = z.object({
  name: z.string().trim().min(1, "Enter a name").max(20, "Keep it under 20 characters"),
  avatar: z.coerce.number().int().min(0).max(11),
  isKids: z.boolean(),
});

export type ProfileFormState = { error?: string } | undefined;

export async function saveProfile(
  _prev: ProfileFormState,
  form: FormData,
): Promise<ProfileFormState> {
  await requireOwner();
  const parsed = profileInput.safeParse({
    name: form.get("name"),
    avatar: form.get("avatar"),
    isKids: form.get("isKids") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const id = form.get("id");
  if (typeof id === "string" && id) {
    await db.update(profile).set(parsed.data).where(eq(profile.id, id));
  } else {
    const [{ n }] = await db.select({ n: count() }).from(profile);
    if (n >= MAX_PROFILES) return { error: `You can have up to ${MAX_PROFILES} profiles.` };
    await db.insert(profile).values({ id: crypto.randomUUID(), ...parsed.data });
  }
  redirect("/profiles?manage=1");
}

export async function deleteProfile(id: string) {
  await requireOwner();
  const [{ n }] = await db.select({ n: count() }).from(profile);
  if (n <= 1) return; // always keep one
  await db.delete(profile).where(eq(profile.id, id));
  const jar = await cookies();
  if (jar.get(PROFILE_COOKIE)?.value === id) jar.delete(PROFILE_COOKIE);
  redirect("/profiles?manage=1");
}

// ---- viewing ----

async function currentProfile() {
  await requireOwner();
  const p = await getActiveProfile();
  if (!p) throw new Error("No profile selected");
  return p;
}

/** Adds or removes a title from My List. Returns whether it is now listed. */
export async function toggleMyList(titleId: string): Promise<boolean> {
  const p = await currentProfile();
  const where = and(eq(myList.profileId, p.id), eq(myList.titleId, titleId));
  const [existing] = await db.select().from(myList).where(where);
  if (existing) {
    await db.delete(myList).where(where);
    return false;
  }
  await db.insert(myList).values({ profileId: p.id, titleId }).onConflictDoNothing();
  return true;
}

export async function saveProgress(titleId: string, positionSec: number, durationSec: number) {
  const p = await currentProfile();
  await upsertProgress(p.id, titleId, positionSec, durationSec);
}

export async function removeFromContinueWatching(titleId: string) {
  const p = await currentProfile();
  await db
    .update(watchProgress)
    .set({ completed: true, positionSec: 0 })
    .where(and(eq(watchProgress.profileId, p.id), eq(watchProgress.titleId, titleId)));
}
