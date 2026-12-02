"use client";

/** Full-viewport Christmas overlay — pointer-events-none; does not block taps. */

const DECOR = "/themes/christmas/decor";
const SNOW_FLOOR = `${DECOR}/snow-floor.png`;
const SNOW_TREE = `${DECOR}/snow-tree.png`;
const ORNAMENTS = `${DECOR}/ornaments-hanging.png`;

/** Trees along the bottom snow band (fixed % positions, responsive scale). */
const BOTTOM_TREES: { left: string; scale: string; opacity: number }[] = [
  { left: "2%", scale: "scale-90", opacity: 0.85 },
  { left: "22%", scale: "scale-75", opacity: 0.65 },
  { left: "50%", scale: "scale-[0.55]", opacity: 0.5 },
  { left: "78%", scale: "scale-80", opacity: 0.7 },
  { left: "92%", scale: "scale-[0.65]", opacity: 0.6 },
];

type Props = {
  enabled: boolean;
};

export function ChristmasSiteOverlay({ enabled }: Props) {
  if (!enabled) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[2] overflow-hidden"
      aria-hidden
    >
      {/* Persistent snow floor — stays on screen while scrolling */}
      <div className="absolute inset-x-0 bottom-0 h-[min(26vh,200px)] sm:h-[min(22vh,220px)]">
        <div
          className="absolute inset-0 bg-[linear-gradient(to_top,rgba(248,250,252,0.38)_0%,rgba(248,250,252,0.12)_45%,transparent_100%)]"
          aria-hidden
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={SNOW_FLOOR}
          alt=""
          className="absolute inset-x-0 bottom-0 h-[55%] w-full object-cover object-bottom opacity-90"
          decoding="async"
        />
        {BOTTOM_TREES.map((tree, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src={SNOW_TREE}
            alt=""
            className={`absolute bottom-0 ${tree.scale} h-[min(28vh,180px)] w-auto max-w-[28vw] object-contain object-bottom sm:h-[min(32vh,200px)]`}
            style={{ left: tree.left, opacity: tree.opacity }}
            decoding="async"
          />
        ))}
      </div>

      {/* Light falling snow (CSS only — not on game art) */}
      <div className="christmas-snow-fall absolute inset-0 opacity-40" aria-hidden />
    </div>
  );
}

/** Small ornament cluster for on-sale game cards (export for GameCard). */
export function ChristmasSaleOrnament({ className = "" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={ORNAMENTS}
      alt=""
      className={`pointer-events-none object-contain drop-shadow-md ${className}`}
      decoding="async"
    />
  );
}