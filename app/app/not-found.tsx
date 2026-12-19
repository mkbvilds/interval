import Link from "next/link";
import Logo from "@/components/ui/Logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-(--gutter) py-6"><Logo /></header>
      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
        <p className="font-display text-[clamp(3rem,10vw,7rem)] leading-none font-extrabold tracking-[-0.05em]">Lost your way?</p>
        <p className="mt-5 max-w-md text-lg text-fg-2">Sorry, we can&apos;t find that page. You&apos;ll find lots to explore on the home page.</p>
        <Link href="/browse" className="mt-8 rounded bg-white px-7 py-3 font-bold text-black hover:bg-white/85">Interval Home</Link>
      </main>
    </div>
  );
}
