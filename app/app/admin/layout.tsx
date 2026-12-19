import Link from "next/link";
import Logo from "@/components/ui/Logo";
import { requireOwner } from "@/lib/dal";

export default async function LibraryLayout({ children }: LayoutProps<"/admin">) {
  await requireOwner();
  return (
    <div className="min-h-dvh bg-bg">
      <header data-titlebar className="flex items-center gap-6 border-b border-line px-(--gutter) py-4">
        <Logo href="/browse" />
        <span className="rounded bg-white/10 px-2 py-0.5 text-xs font-semibold tracking-wide text-fg-2 uppercase">Library</span>
        <nav className="ml-auto flex gap-5 text-sm text-fg-2">
          <Link href="/admin" className="hover:text-fg">Films</Link>
          <Link href="/admin/archive" className="hover:text-fg">Internet Archive</Link>
          <Link href="/settings" className="hover:text-fg">Settings</Link>
          <Link href="/browse" className="hover:text-fg">Back to Interval</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-(--gutter) py-10">{children}</main>
    </div>
  );
}
