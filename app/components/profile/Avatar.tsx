// Twelve original profile avatars: a colour field and a simple motif.

const palettes = [
  ["#ff4a1c", "#ffb347"],
  ["#2f6bff", "#6fe3ff"],
  ["#14b37d", "#c6f36b"],
  ["#b44cff", "#ff7ad9"],
  ["#ffcc00", "#ff6a00"],
  ["#0fb5ae", "#1d3dbf"],
  ["#ff3d6e", "#7a1fff"],
  ["#3a3a40", "#9a9aa3"],
  ["#00c2ff", "#00e09e"],
  ["#ff8a00", "#e5005b"],
  ["#5ee0c0", "#2b59ff"],
  ["#f2e8cf", "#e07a5f"],
];

function Motif({ i }: { i: number }) {
  const c = "rgba(10,10,12,0.85)";
  switch (i % 6) {
    case 0: // eyes + smile
      return (
        <g fill={c}>
          <circle cx="36" cy="42" r="5" />
          <circle cx="64" cy="42" r="5" />
          <path d="M32 60c5 9 31 9 36 0" stroke={c} strokeWidth="6" fill="none" strokeLinecap="round" />
        </g>
      );
    case 1: // two bars
      return (
        <g fill={c}>
          <rect x="30" y="28" width="14" height="44" rx="4" />
          <rect x="56" y="28" width="14" height="44" rx="4" opacity="0.6" />
        </g>
      );
    case 2: // sunrise
      return (
        <g fill={c}>
          <path d="M22 70a28 28 0 0 1 56 0Z" />
          <rect x="18" y="74" width="64" height="6" rx="3" />
        </g>
      );
    case 3: // wink
      return (
        <g stroke={c} strokeWidth="6" strokeLinecap="round" fill="none">
          <path d="M30 42h12" />
          <circle cx="64" cy="42" r="3" fill={c} />
          <path d="M36 62c8 6 22 6 30-2" />
        </g>
      );
    case 4: // rings
      return (
        <g fill="none" stroke={c} strokeWidth="6">
          <circle cx="50" cy="50" r="24" />
          <circle cx="50" cy="50" r="9" fill={c} />
        </g>
      );
    default: // waves
      return (
        <g stroke={c} strokeWidth="6" fill="none" strokeLinecap="round">
          <path d="M20 40c8-8 16 8 24 0s16 8 24 0 8-4 12-2" />
          <path d="M20 60c8-8 16 8 24 0s16 8 24 0 8-4 12-2" />
        </g>
      );
  }
}

export const AVATAR_COUNT = palettes.length;

export default function Avatar({ index, className = "h-10 w-10 rounded" }: { index: number; className?: string }) {
  const [a, b] = palettes[index % palettes.length];
  const id = `av-${index}`;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${id})`} />
      <Motif i={index} />
    </svg>
  );
}
