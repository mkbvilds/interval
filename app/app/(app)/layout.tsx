import ViewerProvider from "@/components/browse/ViewerProvider";
import TopNav from "@/components/browse/TopNav";
import { DetailsModal } from "@/components/browse/DetailsView";
import { Mark } from "@/components/ui/Logo";
import { catalogFor, myListIdsFor, toCard } from "@/lib/catalog";
import { getProfiles, requireViewer } from "@/lib/dal";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { profile } = await requireViewer();
  const [profiles, titles, myListIds] = await Promise.all([
    getProfiles(),
    catalogFor(profile),
    myListIdsFor(profile.id),
  ]);
  const pick = (p: typeof profile) => ({ id: p.id, name: p.name, avatar: p.avatar, isKids: p.isKids });

  return (
    <ViewerProvider
      profile={pick(profile)}
      profiles={profiles.map(pick)}
      catalog={titles.map(toCard)}
      myListIds={myListIds}
    >
      <TopNav />
      <main className="min-h-dvh overflow-x-clip pb-16">{children}</main>
      <footer className="mx-auto max-w-5xl px-(--gutter) pt-8 pb-14 text-[13px] text-muted">
        <Mark className="mb-4 h-6 w-6 text-muted" />
        <p>Interval · your private library. Films are credited on their detail pages.</p>
      </footer>
      <DetailsModal />
    </ViewerProvider>
  );
}
