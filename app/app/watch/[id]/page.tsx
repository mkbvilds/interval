import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Player from "@/components/player/Player";
import { catalogFor, progressFor, toCard } from "@/lib/catalog";
import { requireViewer } from "@/lib/dal";

export async function generateMetadata({ params }: PageProps<"/watch/[id]">): Promise<Metadata> {
  const { profile } = await requireViewer();
  const all = await catalogFor(profile);
  const { id } = await params;
  const title = all.find((x) => x.id === id);
  return { title: title ? `Watch ${title.name}` : "Watch" };
}

export default async function WatchPage({ params }: PageProps<"/watch/[id]">) {
  const { id } = await params;
  const { profile } = await requireViewer();
  const all = await catalogFor(profile);
  const title = all.find((t) => t.id === id);
  if (!title) notFound();

  const progress = await progressFor(profile.id, id);
  const resumeAt = progress && !progress.completed && progress.positionSec > 10 ? progress.positionSec : 0;

  // Up next: the closest genre match, then anything else.
  const others = all.filter((t) => t.id !== id);
  const overlap = (t: (typeof all)[number]) => t.genres.filter((g) => title.genres.includes(g)).length;
  const next = [...others].sort((a, b) => overlap(b) - overlap(a) || b.boost - a.boost)[0];

  return <Player key={id} card={toCard(title)} resumeAt={resumeAt} next={next ? toCard(next) : null} />;
}
