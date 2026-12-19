import type { Metadata } from "next";
import Link from "next/link";
import { inArray } from "drizzle-orm";
import ActionButton from "@/components/admin/ActionButton";
import Avatar from "@/components/profile/Avatar";
import FolderManager from "@/components/settings/FolderManager";
import OwnerForm from "@/components/settings/OwnerForm";
import TmdbForm from "@/components/settings/TmdbForm";
import { ChevronRight } from "@/components/ui/icons";
import Logo from "@/components/ui/Logo";
import { removeSamples } from "@/lib/actions/library";
import { db } from "@/lib/db";
import { title } from "@/lib/db/schema";
import { SAMPLE_IDS } from "@/lib/db/seed";
import { getProfiles, requireOwner } from "@/lib/dal";
import { env } from "@/lib/env";
import { getLibraryFolders, getSetting } from "@/lib/settings";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const owner = await requireOwner();
  const [profiles, folders, savedKey, samples] = await Promise.all([
    getProfiles(),
    getLibraryFolders(),
    getSetting("tmdbKey"),
    db.select({ id: title.id }).from(title).where(inArray(title.id, SAMPLE_IDS)),
  ]);

  return (
    <div className="min-h-dvh bg-bg">
      <header data-titlebar className="flex items-center justify-between border-b border-line px-(--gutter) py-5">
        <Logo href="/browse" />
        <nav className="flex gap-5 text-sm font-semibold text-fg-2">
          <Link href="/admin" className="hover:underline">Library</Link>
          <Link href="/browse" className="hover:underline">Back to Interval</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-3xl px-(--gutter) py-12">
        <h1 className="font-display text-4xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Everything is stored on this Mac. Nothing is sent anywhere except TMDB lookups and the films you stream.
        </p>

        <Section id="library" title="Movie folders">
          <p className="mb-4 text-sm text-fg-2">
            Interval watches these folders for MP4, MOV, M4V, MKV and WebM files. Sub-folders are included. External
            drives work too; their films are hidden while the drive is unplugged.
          </p>
          <FolderManager folders={folders} />
        </Section>

        <Section id="tmdb" title="Film details (TMDB)">
          <TmdbForm hasSavedKey={Boolean(savedKey)} fromEnv={!savedKey && Boolean(env.tmdbKey)} />
        </Section>

        <Section title="You">
          <OwnerForm name={owner.name} email={owner.email} />
        </Section>

        <Section title="Profiles">
          <ul className="divide-y divide-line">
            {profiles.map((p) => (
              <li key={p.id}>
                <Link href={`/profiles/${p.id}/edit`} className="flex items-center gap-4 py-3 hover:bg-white/5">
                  <Avatar index={p.avatar} className="h-10 w-10 rounded" />
                  <span className="flex-1 font-semibold">{p.name}{p.isKids && <span className="ml-2 text-xs text-muted">Kids</span>}</span>
                  <ChevronRight className="h-5 w-5 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
          {profiles.length < 5 && (
            <Link href="/profiles/new" className="mt-3 inline-block text-sm text-fg-2 hover:text-fg hover:underline">+ Add a profile</Link>
          )}
        </Section>

        {samples.length > 0 && (
          <Section title="Sample films">
            <p className="mb-4 text-sm text-fg-2">
              Interval came with {samples.length} short Blender Foundation films so it wasn&apos;t empty on day one.
            </p>
            <ActionButton action={removeSamples} confirm="Remove the sample films from your library?" pendingLabel="Removing…">
              Remove sample films
            </ActionButton>
          </Section>
        )}

        <Section title="Data">
          <p className="text-sm text-fg-2">Your library, lists, progress and artwork live in:</p>
          <p className="mt-2 rounded bg-bg px-3 py-2 font-mono text-xs break-all text-fg-2">{env.dataDir}</p>
          <p className="mt-3 text-xs text-muted">
            Back this folder up to keep your watch history. Deleting it resets Interval (your film files are never touched).
          </p>
        </Section>

        <p className="mt-10 text-xs text-muted">
          Film details and images from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
      </main>
    </div>
  );
}

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-8 scroll-mt-8 rounded-xl border border-line bg-bg-2 p-6">
      <h2 className="mb-4 text-xs font-semibold tracking-[0.18em] text-muted uppercase">{title}</h2>
      {children}
    </section>
  );
}
