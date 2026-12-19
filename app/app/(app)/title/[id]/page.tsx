import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DetailsView } from "@/components/browse/DetailsView";
import { getTitleFor, toCard } from "@/lib/catalog";
import { requireViewer } from "@/lib/dal";

export async function generateMetadata({ params }: PageProps<"/title/[id]">): Promise<Metadata> {
  const { profile } = await requireViewer();
  const t = await getTitleFor(profile, (await params).id);
  return t ? { title: t.name, description: t.logline } : {};
}

export default async function TitlePage({ params }: PageProps<"/title/[id]">) {
  const { profile } = await requireViewer();
  const t = await getTitleFor(profile, (await params).id);
  if (!t) notFound();
  return (
    <div className="mx-auto max-w-[980px] pt-20 sm:pt-24">
      <div className="overflow-hidden bg-bg-2 sm:rounded-lg">
        <DetailsView card={toCard(t)} />
      </div>
    </div>
  );
}
