import { timingSafeEqual } from "node:crypto";
import { closeDb } from "@/lib/db";

// The Mac app calls this before quitting so the database is closed cleanly.
// It only exists when the app started the server with a control token.

export async function POST(req: Request) {
  const token = process.env.INTERVAL_CONTROL_TOKEN;
  const given = req.headers.get("x-interval-control") ?? "";
  if (!token || given.length !== token.length || !timingSafeEqual(Buffer.from(given), Buffer.from(token))) {
    return new Response("Not found", { status: 404 });
  }
  await closeDb();
  return new Response(null, { status: 204 });
}
