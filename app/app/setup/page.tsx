import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SetupForm from "@/components/SetupForm";
import Logo from "@/components/ui/Logo";
import { catalogFor, toCard } from "@/lib/catalog";
import { getOwner } from "@/lib/dal";

export const metadata: Metadata = { title: "Welcome" };

export default async function SetupPage() {
  if (await getOwner()) redirect("/browse");
  const stills = (await catalogFor({ isKids: false })).map(toCard).filter((t) => t.backdrop);
  const mosaic = Array.from({ length: 18 }, (_, i) => stills[i % Math.max(stills.length, 1)]).filter(Boolean);

  return (
    <div className="relative min-h-dvh overflow-hidden bg-bg">
      <div className="absolute inset-0 -top-32 -right-40 -left-40 scale-110 rotate-[-8deg]" aria-hidden>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {mosaic.map((t, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={t.backdrop} alt="" className="aspect-[2/3] w-full rounded-md object-cover" style={{ objectPosition: `${(i * 37) % 100}% 50%` }} />
          ))}
        </div>
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(9,9,10,0.55)_0%,rgba(9,9,10,0.85)_60%,#09090a_100%)]" />

      <header data-titlebar className="relative z-10 px-(--gutter) py-6">
        <Logo size="lg" href="/setup" />
      </header>

      <main className="relative z-10 mx-auto flex max-w-xl flex-col items-center px-6 pt-[10vh] pb-24 text-center">
        <h1 className="animate-rise font-display text-[clamp(2.4rem,6vw,4.25rem)] leading-[0.95] font-extrabold tracking-[-0.045em]">
          Your own cinema,
          <br />
          on this Mac.
        </h1>
        <p className="mt-5 animate-rise text-lg text-fg-2 [animation-delay:80ms]">
          Your films, your list, your progress. Private to you: nothing leaves this computer.
        </p>
        <SetupForm />
      </main>
    </div>
  );
}
