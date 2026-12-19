import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProfileForm from "@/components/profile/ProfileForm";
import Logo from "@/components/ui/Logo";
import { getProfiles, requireOwner } from "@/lib/dal";

export const metadata: Metadata = { title: "Edit profile" };

export default async function EditProfilePage({ params }: PageProps<"/profiles/[id]/edit">) {
  await requireOwner();
  const { id } = await params;
  const profiles = await getProfiles();
  const p = profiles.find((x) => x.id === id);
  if (!p) notFound();
  return (
    <div className="min-h-dvh">
      <header data-titlebar className="px-(--gutter) py-6"><Logo href="/browse" /></header>
      <main className="flex justify-center px-6 pt-10 pb-20">
        <ProfileForm initial={{ id: p.id, name: p.name, avatar: p.avatar, isKids: p.isKids }} canDelete={profiles.length > 1} />
      </main>
    </div>
  );
}
