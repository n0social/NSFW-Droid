/**
 * December sitewide PNG accents — fixed viewport gutters only (not over game cards).
 * Assets: public/themes/christmas/decor/*.png (see scripts/prepare-christmas-decor-assets.py).
 */

export type ChristmasDecorPlacement = {
  id: string;
  src: string;
  /** Tailwind classes: fixed position, size, opacity; stays in margin bands. */
  className: string;
};

const DECOR_BASE = "/themes/christmas/decor";

/** Candidate ornaments per corner — one picked per day (stable, not noisy). */
const CORNER_POOLS: Record<string, { src: string; className: string }[]> = {
  "corner-tl": [
    {
      src: `${DECOR_BASE}/mistletoe-sprig.png`,
      className:
        "fixed left-0 top-[4.5rem] z-[1] hidden h-20 w-20 object-contain object-left-top opacity-70 sm:block md:top-[5rem] md:h-28 md:w-28 lg:h-32 lg:w-32",
    },
    {
      src: `${DECOR_BASE}/icon-holly.png`,
      className:
        "fixed left-3 top-[4.75rem] z-[1] hidden h-14 w-14 object-contain opacity-65 sm:block md:h-16 md:w-16",
    },
    {
      src: `${DECOR_BASE}/icon-bells.png`,
      className:
        "fixed left-1 top-[5rem] z-[1] hidden h-16 w-16 object-contain opacity-75 sm:block md:h-20 md:w-20",
    },
  ],
  "corner-tr": [
    {
      src: `${DECOR_BASE}/ornaments-hanging.png`,
      className:
        "fixed right-0 top-[4.25rem] z-[1] hidden h-24 w-16 object-contain object-right-top opacity-80 sm:block md:h-32 md:w-20",
    },
    {
      src: `${DECOR_BASE}/icon-bauble.png`,
      className:
        "fixed right-4 top-[5rem] z-[1] hidden h-12 w-12 object-contain opacity-70 sm:block md:h-14 md:w-14",
    },
  ],
  "corner-bl": [
    {
      src: `${DECOR_BASE}/snow-tree.png`,
      className:
        "fixed bottom-4 left-0 z-[1] hidden h-28 w-20 object-contain object-left-bottom opacity-55 sm:block md:h-36 md:w-24",
    },
    {
      src: `${DECOR_BASE}/icon-tree.png`,
      className:
        "fixed bottom-8 left-2 z-[1] hidden h-16 w-12 object-contain opacity-60 sm:block",
    },
  ],
  "corner-br": [
    {
      src: `${DECOR_BASE}/icon-candy-cane.png`,
      className:
        "fixed bottom-10 right-3 z-[1] hidden h-14 w-10 object-contain opacity-65 sm:block md:h-16 md:w-12",
    },
    {
      src: `${DECOR_BASE}/icon-snowman.png`,
      className:
        "fixed bottom-6 right-1 z-[1] hidden h-16 w-14 object-contain opacity-60 sm:block md:h-20 md:w-16",
    },
  ],
  "gutter-rail-left": [
    {
      src: `${DECOR_BASE}/collage-garland-sheet.png`,
      className:
        "fixed left-0 top-1/3 z-[1] hidden h-40 w-24 -translate-y-1/2 object-contain object-left opacity-25 xl:block 2xl:h-48 2xl:w-28",
    },
  ],
  "gutter-rail-right": [
    {
      src: `${DECOR_BASE}/icon-gingerbread.png`,
      className:
        "fixed right-4 top-[42%] z-[1] hidden h-12 w-12 object-contain opacity-50 xl:block",
    },
    {
      src: `${DECOR_BASE}/icon-stocking.png`,
      className:
        "fixed right-2 top-[58%] z-[1] hidden h-14 w-10 object-contain opacity-45 xl:block",
    },
  ],
};

function daySeed(date: Date): number {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  return y * 10000 + m * 100 + d;
}

function pickIndex(seed: number, slot: string, len: number): number {
  let h = seed;
  for (let i = 0; i < slot.length; i++) h = (h * 31 + slot.charCodeAt(i)) >>> 0;
  return len > 0 ? h % len : 0;
}

/** Deterministic “random” placements — same all day, swaps at midnight UTC. */
export function christmasSitewidePlacements(date: Date = new Date()): ChristmasDecorPlacement[] {
  const seed = daySeed(date);
  const out: ChristmasDecorPlacement[] = [];

  for (const [slot, options] of Object.entries(CORNER_POOLS)) {
    const idx = pickIndex(seed, slot, options.length);
    const pick = options[idx]!;
    out.push({
      id: `${slot}-${idx}`,
      src: pick.src,
      className: pick.className,
    });
  }

  return out;
}