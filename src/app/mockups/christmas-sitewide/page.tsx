import type { Metadata } from "next";
import Link from "next/link";
import { ChristmasSitewideDecor } from "@/components/theme/ChristmasSitewideDecor";
import { christmasSitewidePlacements } from "@/lib/christmas-sitewide-decor";

export const metadata: Metadata = {
  title: "Christmas sitewide decor mockup",
  robots: { index: false, follow: false },
};

const PLACEHOLDER_GAMES = Array.from({ length: 8 }, (_, i) => ({
  id: i,
  title: `Listing slot ${i + 1}`,
}));

export default function ChristmasSitewideMockupPage() {
  const placements = christmasSitewidePlacements();

  return (
    <div className="relative min-h-screen bg-[#14061C] text-[#F0FDF4]">
      <ChristmasSitewideDecor enabled showPlacementGuides={false} />

      {/* Fake header band — decor sits below this, not on cards */}
      <header className="relative z-[2] border-b border-[#22C55E]/30 bg-[#241033]/90 px-4 py-4 text-center text-sm font-bold">
        Site header (decor clears below this — sm+)
      </header>

      <main className="relative z-[2] mx-auto max-w-5xl px-4 py-8">
        <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-[#86EFAC]">
          Sitewide decor mockup
        </p>
        <h1 className="mt-2 text-center text-2xl font-black">Home — safe zones</h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm text-[#BBF7D0]/85">
          PNG accents live in viewport margins (fixed, z-index 1). Catalog content stays z-index 2+
          so decorations never sit on game thumbnails.
        </p>

        <section className="mt-8 rounded-xl border border-dashed border-[#22C55E]/40 bg-[#241033]/50 p-4">
          <h2 className="text-sm font-bold text-[#FDE68A]">Today&apos;s placements (UTC day seed)</h2>
          <ul className="mt-2 space-y-1 text-xs text-[#E9D5FF]">
            {placements.map((p) => (
              <li key={p.id}>
                <span className="font-mono text-[#86EFAC]">{p.id}</span>
                {" — "}
                <span className="text-[#BBF7D0]/80">{p.src.replace(/^.*\//, "")}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8" aria-label="Placeholder catalog grid">
          <h2 className="mb-4 text-lg font-black">Trending (placeholder cards)</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {PLACEHOLDER_GAMES.map((g) => (
              <article
                key={g.id}
                className="aspect-[3/4] rounded-lg border-2 border-[#C026D3]/40 bg-[linear-gradient(145deg,#2d1b4e,#1a0a28)] p-2 shadow-inner"
              >
                <div className="flex h-full flex-col justify-end">
                  <span className="text-[10px] font-bold uppercase text-[#FF4D8D]">No decor</span>
                  <p className="text-xs font-semibold text-[#E9D5FF]">{g.title}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <p className="mt-10 text-center text-xs text-[#E9D5FF]/70">
          <Link href="/mockups/christmas-welcome" className="underline">
            Welcome + wreath mockup
          </Link>
          {" · "}
          <Link href="/mockups/christmas-age-gate" className="underline">
            Age gate mockup
          </Link>
        </p>
      </main>
    </div>
  );
}