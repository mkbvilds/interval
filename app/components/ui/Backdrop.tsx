/* eslint-disable @next/next/no-img-element */

// A film's still, or (while it has none yet) a quiet gradient picked from its name.
const PAIRS = [
  ["#3a1c14", "#0f0f12"],
  ["#14263a", "#0b0b0d"],
  ["#2b1838", "#0c0b10"],
  ["#1d3229", "#0a0c0b"],
  ["#3a2f14", "#0f0e0b"],
  ["#2e1420", "#0d0a0c"],
];

export default function Backdrop({
  src,
  seed,
  className = "",
  ...rest
}: React.ImgHTMLAttributes<HTMLImageElement> & { src: string; seed: string }) {
  if (src) return <img src={src} alt="" className={className} {...rest} />;
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [a, b] = PAIRS[h % PAIRS.length];
  return (
    <div
      aria-hidden
      className={className}
      style={{ background: `radial-gradient(120% 90% at 20% 15%, ${a} 0%, ${b} 70%)` }}
    />
  );
}
