import type { Metadata } from "next";
import Link from "next/link";
import { VesperWelcomeCard } from "@/components/VesperWelcomeCard";

export const metadata: Metadata = {
  title: "Christmas gate + welcome mockup — NSFW Droid",
  robots: { index: false, follow: false },
};

export default function ChristmasWelcomeMockupPage() {
  return (
    <div className="relative min-h-screen bg-[#14061C] text-[#F0FDF4]">
      <VesperWelcomeCard
        ageVerified
        themeId="christmas"
        previewChristmas
        previewForceOpen
      />
      <div className="relative z-[1] mx-auto max-w-lg px-6 py-10 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E9D5FF]/70">
          Internal mockup
        </p>
        <p className="mt-2 text-sm text-[#E9D5FF]/80">
          Same welcome layout as prod; December adds the wreath frame and elf Vesper cutout.
        </p>
        <Link
          href="/mockups/christmas-age-gate"
          className="mt-4 inline-flex text-sm font-bold text-[#FF4D8D] underline"
        >
          Age gate only mockup
        </Link>
        <p className="mt-6 text-xs text-[#E9D5FF]/60">
          Saved previews (after deploy):{" "}
          <a href="/mockups/christmas-welcome-mockup.png" className="underline">
            welcome png
          </a>
          {" · "}
          <a href="/mockups/christmas-age-gate-mockup.png" className="underline">
            age gate png
          </a>
        </p>
      </div>
    </div>
  );
}