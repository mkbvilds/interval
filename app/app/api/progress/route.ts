import { z } from "zod";
import { getActiveProfile, getOwner } from "@/lib/dal";
import { upsertProgress } from "@/lib/progress";
import { isSameOrigin } from "@/lib/same-origin";

// Receives navigator.sendBeacon() from the player when the window closes,
// where a Server Action can't be used.

const body = z.object({
  titleId: z.string().min(1),
  positionSec: z.number().nonnegative(),
  durationSec: z.number().positive(),
});

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return new Response(null, { status: 403 });
  if (!(await getOwner())) return new Response(null, { status: 401 });
  const profile = await getActiveProfile();
  if (!profile) return new Response(null, { status: 400 });

  let json: unknown;
  try {
    json = JSON.parse(await req.text());
  } catch {
    return new Response(null, { status: 400 });
  }
  const parsed = body.safeParse(json);
  if (!parsed.success) return new Response(null, { status: 400 });

  const { titleId, positionSec, durationSec } = parsed.data;
  await upsertProgress(profile.id, titleId, positionSec, durationSec);
  return new Response(null, { status: 204 });
}
