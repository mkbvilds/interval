import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { title } from "@/lib/db/schema";
import { ensureDb } from "@/lib/db/setup";
import { env } from "@/lib/env";
import { isSameOrigin } from "@/lib/same-origin";

// Artwork captured from the films themselves (when there's no TMDB image),
// stored as JPEGs in the data folder.

const dir = () => path.join(env.dataDir, "artwork");
const SAFE_ID = /^[a-z0-9-]+$/;

export async function GET(_req: Request, ctx: RouteContext<"/api/artwork/[id]">) {
  const { id } = await ctx.params;
  if (!SAFE_ID.test(id)) return new Response("Not found", { status: 404 });
  try {
    const file = await readFile(path.join(dir(), `${id}.jpg`));
    return new Response(file, {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

/** Body: the JPEG. Query: duration (s) and at (s, where the still was taken). */
export async function POST(req: Request, ctx: RouteContext<"/api/artwork/[id]">) {
  if (!isSameOrigin(req)) return new Response(null, { status: 403 });
  const { id } = await ctx.params;
  if (!SAFE_ID.test(id)) return new Response(null, { status: 400 });
  await ensureDb();
  const [t] = await db.select().from(title).where(eq(title.id, id));
  if (!t) return new Response(null, { status: 404 });

  const bytes = new Uint8Array(await req.arrayBuffer());
  const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8;
  if (!isJpeg || bytes.length > 8 * 1024 * 1024) return new Response(null, { status: 400 });

  await mkdir(dir(), { recursive: true });
  await writeFile(path.join(dir(), `${id}.jpg`), bytes);

  const url = new URL(req.url);
  const duration = Math.round(Number(url.searchParams.get("duration")) || 0);
  const at = Math.round(Number(url.searchParams.get("at")) || 0);
  await db
    .update(title)
    .set({
      backdropUrl: `/api/artwork/${id}?v=${Date.now()}`,
      durationSec: t.durationSec || duration,
      previewAtSec: t.previewAtSec || at,
      updatedAt: new Date(),
    })
    .where(eq(title.id, id));
  revalidatePath("/", "layout");
  return Response.json({ ok: true });
}
