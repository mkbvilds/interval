import type { Metadata } from "next";
import ProfileForm from "@/components/profile/ProfileForm";
import Logo from "@/components/ui/Logo";
import { getProfiles, requireOwner } from "@/lib/dal";

export const metadata: Metadata = { title: "Add profile" };

export default async function NewProfilePage() {
  await requireOwner();
  const count = (await getProfiles()).length;
  return (
    <div className="min-h-dvh">
      <header data-titlebar className="px-(--gutter) py-6"><Logo href="/browse" /></header>
      <main className="flex justify-center px-6 pt-10 pb-20">
        <ProfileForm initial={{ name: "", avatar: count % 12, isKids: false }} canDelete={false} />
      </main>
    </div>
  );
}
