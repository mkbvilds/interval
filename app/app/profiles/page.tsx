import type { Metadata } from "next";
import Link from "next/link";
import Avatar from "@/components/profile/Avatar";
import { PencilIcon, PlusIcon } from "@/components/ui/icons";
import Logo from "@/components/ui/Logo";
import { selectProfile } from "@/lib/actions/viewer";
import { getProfiles, requireOwner } from "@/lib/dal";

export const metadata: Metadata = { title: "Who's watching?" };

export default async function ProfilesPage({ searchParams }: PageProps<"/profiles">) {
  await requireOwner();
  const manage = (await searchParams).manage === "1";
  const profiles = await getProfiles();

  return (
    <div className="flex min-h-dvh flex-col">
      <header data-titlebar className="px-(--gutter) py-6">
        <Logo href="/browse" />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
        <h1 className="animate-fade-in font-display text-[clamp(2rem,5vw,3.5rem)] font-bold tracking-tight">
          {manage ? "Manage profiles" : "Who's watching?"}
        </h1>
        <ul className="mt-10 flex flex-wrap justify-center gap-4 sm:gap-7">
          {profiles.map((p, i) => (
            <li key={p.id} className="animate-rise" style={{ animationDelay: `${i * 60}ms` }}>
              {manage ? (
                <Link href={`/profiles/${p.id}/edit`} className="group block w-[22vw] max-w-36 min-w-24">
                  <div className="relative">
                    <Avatar index={p.avatar} className="aspect-square w-full rounded-md opacity-50" />
                    <span className="absolute inset-0 grid place-items-center">
                      <span className="grid h-12 w-12 place-items-center rounded-full border-2 border-white bg-black/40 transition group-hover:scale-110">
                        <PencilIcon className="h-6 w-6" />
                      </span>
                    </span>
                  </div>
                  <ProfileName name={p.name} kids={p.isKids} />
                </Link>
              ) : (
                <form action={selectProfile.bind(null, p.id)}>
                  <button className="group block w-[22vw] max-w-36 min-w-24">
                    <Avatar
                      index={p.avatar}
                      className="aspect-square w-full rounded-md ring-white ring-offset-4 ring-offset-bg transition group-hover:ring-[3px] group-focus-visible:ring-[3px]"
                    />
                    <ProfileName name={p.name} kids={p.isKids} />
                  </button>
                </form>
              )}
            </li>
          ))}
          {profiles.length < 5 && (
            <li className="animate-rise" style={{ animationDelay: `${profiles.length * 60}ms` }}>
              <Link href="/profiles/new" className="group block w-[22vw] max-w-36 min-w-24">
                <span className="grid aspect-square w-full place-items-center rounded-md border-2 border-dashed border-white/25 text-muted transition group-hover:border-white group-hover:bg-white/5 group-hover:text-fg">
                  <PlusIcon className="h-12 w-12" />
                </span>
                <span className="mt-3 block text-muted group-hover:text-fg">Add Profile</span>
              </Link>
            </li>
          )}
        </ul>
        <Link
          href={manage ? "/profiles" : "/profiles?manage=1"}
          className={`mt-14 px-7 py-2.5 text-lg tracking-wide transition ${
            manage ? "bg-white font-semibold text-black hover:bg-accent hover:text-white" : "border border-muted text-muted hover:border-white hover:text-fg"
          }`}
        >
          {manage ? "Done" : "Manage Profiles"}
        </Link>
      </main>
    </div>
  );
}

function ProfileName({ name, kids }: { name: string; kids: boolean }) {
  return (
    <span className="mt-3 block truncate text-muted transition group-hover:text-fg">
      {name}
      {kids && <span className="ml-1.5 rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-fg uppercase">Kids</span>}
    </span>
  );
}
