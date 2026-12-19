import type { Metadata } from "next";
import Link from "next/link";
import Billboard from "@/components/browse/Billboard";
import Row from "@/components/browse/Row";
import { browseFor } from "@/lib/catalog";
import { requireViewer } from "@/lib/dal";

export const metadata: Metadata = { title: "Home" };

export default async function BrowsePage() {
  const { profile } = await requireViewer();
  const { billboard, rows } = await browseFor(profile);

  if (!billboard) {
    return (
      <div className="grid min-h-[70vh] place-items-center px-6 pt-24 text-center">
        <div>
          <p className="font-display text-4xl font-bold tracking-tight">Your library is empty</p>
          <p className="mx-auto mt-3 max-w-md text-fg-2">
            Point Interval at the folders where you keep films, or add classics from the Internet Archive.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/settings#library" className="rounded bg-accent px-6 py-3 font-semibold text-white hover:bg-accent-2">Choose movie folders</Link>
            <Link href="/admin/archive" className="rounded bg-white/10 px-6 py-3 font-semibold hover:bg-white/15">Browse the Internet Archive</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Billboard card={billboard} />
      <div className="relative z-10 -mt-[8vw] space-y-2 sm:-mt-[11vw]">
        {rows.map((r) => (
          <Row key={r.id} title={r.title} items={r.items} kind={r.kind} progress={r.progress} />
        ))}
      </div>
    </>
  );
}
