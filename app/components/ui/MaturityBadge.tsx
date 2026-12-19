export default function MaturityBadge({ rating, className = "" }: { rating: string; className?: string }) {
  if (!rating) return null;
  return (
    <span
      className={`inline-flex items-center border border-white/40 px-1.5 py-px text-[11px] leading-4 font-semibold text-fg-2 ${className}`}
      title={`Rated ${rating}`}
    >
      {rating}
    </span>
  );
}
