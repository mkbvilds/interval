import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { title } from "@/lib/db/schema";
import { ensureDb } from "@/lib/db/setup";

// Streams a film from this Mac's disk, with byte ranges so the player can seek.
// Only files the library scanner found can be served: the path comes from the
// database, never from the request.

const TYPES: Record<string, string> = {
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".mov": "video/quicktime",
  ".mkv": "video/x-matroska",
  ".webm": "video/webm",
};

const CHUNK = 8 * 1024 * 1024;

export async function GET(req: Request, ctx: RouteContext<"/api/media/[id]">) {
  const { id } = await ctx.params;
  await ensureDb();
  const [t] = await db
    .select({ localPath: title.localPath })
    .from(title)
    .where(and(eq(title.id, id), eq(title.source, "local")));
  if (!t?.localPath) return new Response("Not found", { status: 404 });

  const info = await stat(t.localPath).catch(() => null);
  if (!info?.isFile()) return new Response("The file isn't there any more", { status: 404 });

  const size = info.size;
  const type = TYPES[path.extname(t.localPath).toLowerCase()] ?? "application/octet-stream";
  const headers: Record<string, string> = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-store",
    "Last-Modified": info.mtime.toUTCString(),
  };

  const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (!range) {
    const stream = createReadStream(t.localPath);
    req.signal.addEventListener("abort", () => stream.destroy());
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      headers: { ...headers, "Content-Length": String(size) },
    });
  }

  let start: number;
  let end: number;
  if (range[1] === "") {
    // "bytes=-500": the last 500 bytes
    start = Math.max(0, size - Number(range[2]));
    end = size - 1;
  } else {
    start = Number(range[1]);
    end = range[2] ? Math.min(Number(range[2]), size - 1) : Math.min(start + CHUNK - 1, size - 1);
  }
  if (start >= size || start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }

  const stream = createReadStream(t.localPath, { start, end });
  req.signal.addEventListener("abort", () => stream.destroy());
  return new Response(Readable.toWeb(stream) as ReadableStream, {
    status: 206,
    headers: {
      ...headers,
      "Content-Length": String(end - start + 1),
      "Content-Range": `bytes ${start}-${end}/${size}`,
    },
  });
}
