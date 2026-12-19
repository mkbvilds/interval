"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "../db";
import { title } from "../db/schema";
import { requireOwner } from "../dal";
import { ignorePath } from "../settings";

const list = z
  .string()
  .transform((s) => s.split(",").map((x) => x.trim()).filter(Boolean));

const titleInput = z.object({
  id: z
    .string()
    .trim()
    .min(1, "Add a URL slug")
    .regex(/^[a-z0-9-]+$/, "Slug: lowercase letters, numbers and dashes only"),
  name: z.string().trim().min(1, "Add a title"),
  year: z.coerce.number().int().min(1888).max(2100),
  maturity: z.string().trim().max(10),
  durationSec: z.coerce.number().int().min(0),
  genres: list,
  directors: list,
  cast: list,
  logline: z.string().trim().max(140, "Keep the tagline under 140 characters"),
  synopsis: z.string().trim(),
  credit: z.string().trim(),
  backdropUrl: z.string().trim(),
  frameUrlTemplate: z.string().trim().transform((s) => s || null),
  previewAtSec: z.coerce.number().int().min(0),
  videoUrl: z.string().trim().transform((s) => s || null),
  status: z.enum(["draft", "ready", "missing"]),
  featured: z.boolean(),
  boost: z.coerce.number(),
});

export type TitleFormState = { error?: string; saved?: boolean } | undefined;

export async function saveTitle(_prev: TitleFormState, form: FormData): Promise<TitleFormState> {
  await requireOwner();
  const raw = Object.fromEntries(form.entries());
  const parsed = titleInput.safeParse({ ...raw, featured: form.get("featured") === "on" });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const originalId = form.get("originalId");
  const data = { ...parsed.data, updatedAt: new Date() };

  if (typeof originalId === "string" && originalId) {
    data.id = originalId; // the slug is fixed once created (lists and progress point at it)
    await db.update(title).set(data).where(eq(title.id, originalId));
  } else {
    const [clash] = await db.select({ id: title.id }).from(title).where(eq(title.id, data.id));
    if (clash) return { error: `A title with the slug "${data.id}" already exists.` };
    if (!data.videoUrl) return { error: "Add the video URL." };
    await db.insert(title).values({ ...data, source: "web" });
  }
  revalidatePath("/", "layout");
  redirect(`/admin/titles/${data.id}?saved=1`);
}

export async function deleteTitle(id: string) {
  await requireOwner();
  // Removes the title from Interval only. Files on disk are never touched.
  const [row] = await db.select({ localPath: title.localPath }).from(title).where(eq(title.id, id));
  if (row?.localPath) await ignorePath(row.localPath);
  await db.delete(title).where(eq(title.id, id));
  revalidatePath("/", "layout");
  redirect("/admin");
}
