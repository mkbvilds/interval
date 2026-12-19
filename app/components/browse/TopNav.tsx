"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { selectProfile } from "@/lib/actions/viewer";
import Avatar from "../profile/Avatar";
import { ChevronDown, CloseIcon, PencilIcon, SearchIcon } from "../ui/icons";
import Logo from "../ui/Logo";
import { useViewer } from "./ViewerProvider";

const links = [
  { href: "/browse", label: "Home" },
  { href: "/films", label: "Films" },
  { href: "/latest", label: "New & Popular" },
  { href: "/my-list", label: "My List" },
];

export default function TopNav() {
  const pathname = usePathname();
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      data-titlebar
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-500 ${
        solid ? "bg-bg/95 backdrop-blur-md" : "bg-gradient-to-b from-black/80 via-black/30 to-transparent"
      }`}
    >
      <div className="flex h-16 items-center gap-6 px-(--gutter) lg:h-[68px] lg:gap-10">
        <Logo href="/browse" />
        <nav className="hidden items-center gap-5 text-sm md:flex">
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`transition-colors ${active ? "font-semibold text-fg" : "text-fg-2 hover:text-muted"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <MobileNav pathname={pathname} />
        <div className="ml-auto flex items-center gap-4 sm:gap-5">
          <Suspense fallback={<div className="h-8 w-8" />}>
            <SearchBox />
          </Suspense>
          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}

function MobileNav({ pathname }: { pathname: string }) {
  const current = links.find((l) => l.href === pathname)?.label ?? "Browse";
  return (
    <details className="group relative md:hidden">
      <summary className="flex cursor-pointer list-none items-center gap-1 text-sm font-semibold">
        {current} <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
      </summary>
      <div className="absolute top-9 left-1/2 w-56 -translate-x-1/2 border border-line bg-bg/95 py-2 text-center backdrop-blur">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="block py-3 text-sm text-fg-2 hover:bg-white/5 hover:text-fg">
            {l.label}
          </Link>
        ))}
      </div>
    </details>
  );
}

function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(pathname === "/search");
  const [q, setQ] = useState(() => (pathname === "/search" ? (params.get("q") ?? "") : ""));
  const input = useRef<HTMLInputElement>(null);
  const lastPage = useRef("/browse");

  // Leaving the search page clears and closes the box.
  const [prevPath, setPrevPath] = useState(pathname);
  if (pathname !== prevPath) {
    setPrevPath(pathname);
    if (pathname !== "/search") {
      setQ("");
      setOpen(false);
    }
  }

  useEffect(() => {
    if (pathname !== "/search") lastPage.current = pathname;
  }, [pathname]);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  function update(value: string) {
    setQ(value);
    if (value.trim()) router.replace(`/search?q=${encodeURIComponent(value)}`, { scroll: false });
    else router.replace(lastPage.current, { scroll: false });
  }

  return (
    <div
      className={`flex items-center border transition-all duration-300 ${
        open ? "w-48 border-white/80 bg-black/80 sm:w-72" : "w-8 border-transparent"
      }`}
    >
      <button
        type="button"
        aria-label="Search"
        onClick={() => setOpen(true)}
        className="grid h-8 w-8 shrink-0 place-items-center"
      >
        <SearchIcon className="h-5 w-5" />
      </button>
      {open && (
        <>
          <input
            ref={input}
            value={q}
            onChange={(e) => update(e.target.value)}
            onBlur={() => !q && setOpen(false)}
            onKeyDown={(e) => e.key === "Escape" && (update(""), setOpen(false))}
            placeholder="Titles, people, genres"
            aria-label="Search titles, people, genres"
            className="h-8 min-w-0 flex-1 bg-transparent pr-2 text-sm text-fg placeholder:text-muted focus:outline-none"
          />
          {q && (
            <button type="button" aria-label="Clear search" onClick={() => update("")} className="pr-2">
              <CloseIcon className="h-4 w-4" />
            </button>
          )}
        </>
      )}
    </div>
  );
}

function ProfileMenu() {
  const { profile, profiles } = useViewer();
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = () => {
    clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const hide = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 250);
  };

  return (
    <div className="relative" onMouseEnter={show} onMouseLeave={hide}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2"
      >
        <Avatar index={profile.avatar} className="h-8 w-8 rounded" />
        <ChevronDown className={`hidden h-4 w-4 transition-transform sm:block ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute top-12 right-0 w-60 animate-fade-in border border-line bg-bg/95 text-sm shadow-2xl backdrop-blur"
        >
          <div className="py-2">
            {profiles
              .filter((p) => p.id !== profile.id)
              .map((p) => (
                <form key={p.id} action={selectProfile.bind(null, p.id)}>
                  <button className="flex w-full items-center gap-3 px-4 py-2 text-left text-fg-2 hover:text-fg hover:underline">
                    <Avatar index={p.avatar} className="h-8 w-8 rounded" />
                    {p.name}
                  </button>
                </form>
              ))}
            <Link href="/profiles?manage=1" className="flex items-center gap-3 px-4 py-2 text-fg-2 hover:text-fg hover:underline">
              <span className="grid h-8 w-8 place-items-center">
                <PencilIcon className="h-5 w-5" />
              </span>
              Manage profiles
            </Link>
          </div>
          <div className="border-t border-line py-2">
            <Link href="/admin" className="block px-4 py-2 text-fg-2 hover:text-fg hover:underline">
              Manage library
            </Link>
            <Link href="/settings" className="block px-4 py-2 text-fg-2 hover:text-fg hover:underline">
              Settings
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
