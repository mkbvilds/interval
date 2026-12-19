import Link from "next/link";

export function Mark({ className = "h-6 w-6" }: { className?: string }) {
  // Two bars with a gap: the "interval" between them.
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect x="5" y="4" width="8" height="24" rx="2.5" fill="currentColor" />
      <rect x="19" y="4" width="8" height="24" rx="2.5" fill="currentColor" opacity="0.55" />
    </svg>
  );
}

export default function Logo({ href = "/", size = "md" }: { href?: string; size?: "md" | "lg" }) {
  return (
    <Link
      href={href}
      aria-label="Interval home"
      className={`flex shrink-0 items-center gap-1.5 font-display font-extrabold tracking-[-0.04em] text-fg ${
        size === "lg" ? "text-4xl" : "text-[26px]"
      }`}
    >
      <Mark className={`text-accent ${size === "lg" ? "h-9 w-9" : "h-6 w-6"}`} />
      interval
    </Link>
  );
}
