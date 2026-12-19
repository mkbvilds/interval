import type { Metadata } from "next";
import Row from "@/components/browse/Row";
import { browseFor } from "@/lib/catalog";
import { requireViewer } from "@/lib/dal";

export const metadata: Metadata = { title: "New & Popular" };

export default async function LatestPage() {
  const { profile } = await requireViewer();
  const { rows } = await browseFor(profile);
  const wanted = ["top10", "new", "quick"];
  return (
    <div className="pt-28">
      <h1 className="mb-8 px-(--gutter) font-display text-4xl font-extrabold tracking-tight">New &amp; Popular</h1>
      {rows
        .filter((r) => wanted.includes(r.id))
        .map((r) => (
          <Row key={r.id} title={r.title} items={r.items} kind={r.kind} />
        ))}
    </div>
  );
}
