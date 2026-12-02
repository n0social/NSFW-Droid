"use client";

import { christmasSitewidePlacements } from "@/lib/christmas-sitewide-decor";

type Props = {
  enabled: boolean;
  /** Mockup: draw slot outlines for design review. */
  showPlacementGuides?: boolean;
};

export function ChristmasSitewideDecor({ enabled, showPlacementGuides = false }: Props) {
  if (!enabled) return null;

  const placements = christmasSitewidePlacements();

  return (
    <div className="pointer-events-none fixed inset-0 z-[1] overflow-hidden" aria-hidden>
      {showPlacementGuides &&
        placements.map((p) => (
          <span
            key={`guide-${p.id}`}
            className={`${p.className} ring-1 ring-[#22C55E]/60 ring-offset-0`}
            title={p.id}
          />
        ))}
      {placements.map((p) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={p.id} src={p.src} alt="" className={p.className} decoding="async" loading="lazy" />
      ))}
    </div>
  );
}