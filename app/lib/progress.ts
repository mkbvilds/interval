import "server-only";
import { db } from "./db";
import { watchProgress } from "./db/schema";

export async function upsertProgress(
  profileId: string,
  titleId: string,
  positionSec: number,
  durationSec: number,
) {
  if (!Number.isFinite(positionSec) || !Number.isFinite(durationSec) || durationSec <= 0) return;
  // The last 5% is credits: count it as finished.
  const completed = positionSec >= durationSec * 0.95;
  const values = {
    positionSec: completed ? 0 : positionSec,
    durationSec,
    completed,
    updatedAt: new Date(),
  };
  await db
    .insert(watchProgress)
    .values({ profileId, titleId, ...values })
    .onConflictDoUpdate({ target: [watchProgress.profileId, watchProgress.titleId], set: values });
}
