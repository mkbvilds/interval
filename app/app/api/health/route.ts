import { ensureDb } from "@/lib/db/setup";

// The Mac app waits for this before showing the window.
export async function GET() {
  await ensureDb();
  return Response.json({ ok: true });
}
