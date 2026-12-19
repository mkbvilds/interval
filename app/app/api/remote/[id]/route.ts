import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { title } from "@/lib/db/schema";
import { ensureDb } from "@/lib/db/setup";

// Relays an Internet Archive title's video through Interval so the browser
// can grab a still from it for artwork (the archive's video servers don't send
// CORS headers, which canvas needs). Playback itself streams directly.

export async function GET(req: Request, ctx: RouteContext<"/api/remote/[id]">) {
  const { id } = await ctx.params;
  await ensureDb();
  const [t] = await db.select({ videoUrl: title.videoUrl }).from(title).where(eq(title.id, id));
  if (!t?.videoUrl) return new Response("Not found", { status: 404 });

  const url = new URL(t.videoUrl);
  if (url.protocol !== "https:" || !/(^|\.)archive\.org$/.test(url.hostname)) {
    return new Response("Only Internet Archive videos are relayed", { status: 400 });
  }

  const upstream = await fetch(url, {
    headers: req.headers.get("range") ? { range: req.headers.get("range")! } : {},
    signal: req.signal,
    redirect: "follow",
  });
  const headers = new Headers();
  for (const h of ["content-type", "content-length", "content-range", "accept-ranges"]) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  headers.set("cache-control", "no-store");
  return new Response(upstream.body, { status: upstream.status, headers });
}
