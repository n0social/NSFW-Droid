import type { Metadata } from "next";
import Link from "next/link";
import {
  ChristmasSaleOrnament,
  ChristmasSiteOverlay,
} from "@/components/theme/ChristmasSiteOverlay";

export const metadata: Metadata = {
  title: "Christmas sitewide overlay mockup",
  robots: { index: false, follow: false },
};

const CARDS = [
  { title: "Regular listing", onSale: false },
  { title: "[50% off] Winter sale", onSale: true },
  { title: "Another title", onSale: false },
  { title: "[Sale] Limited deal", onSale: true },
];

export default function ChristmasSitewideMockupPage() {
  return (
    <div className="relative min-h-[120vh] bg-[#14061C] text-[#F0FDF4]">
      <ChristmasSiteOverlay enabled />

      <header className="relative z-[3] border-b border-[#22C55E]/30 bg-[#241033]/90 px-4 py-4 text-center text-sm font-bold">
        Header — taps still work (overlay is pointer-events-none)
      </header>

      <main className="relative z-[3] mx-auto max-w-5xl px-4 py-8">
        <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-[#86EFAC]">
          Full-viewport overlay mockup
        </p>
        <h1 className="mt-2 text-center text-2xl font-black">Snow band + trees (fixed bottom)</h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm text-[#BBF7D0]/85">
          Scroll this page: the bottom snow and trees stay pinned. Ornament clusters hang on sale-style
          titles only (same asset as production GameCard).
        </p>

        <section className="mt-10" aria-label="Placeholder catalog grid">
          <h2 className="mb-4 text-lg font-black">Sample cards</h2>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-4">
            {CARDS.map((g, i) => (
              <article
                key={i}
                className="relative aspect-[3/4] overflow-visible rounded-lg border-2 border-[#C026D3]/40 bg-[linear-gradient(145deg,#2d1b4e,#1a0a28)] p-2 shadow-inner"
              >
                {g.onSale && (
                  <ChristmasSaleOrnament className="absolute -right-2 -top-5 z-10 h-14 w-10" />
                )}
                <div className="flex h-full flex-col justify-end">
                  <span className="text-[10px] font-bold uppercase text-[#FF4D8D]">
                    {g.onSale ? "On sale" : "Standard"}
                  </span>
                  <p className="text-xs font-semibold text-[#E9D5FF]">{g.title}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <p className="mt-[40vh] text-center text-sm text-[#E9D5FF]/80">
          Extra scroll room — snow floor should still sit on the viewport bottom.
        </p>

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