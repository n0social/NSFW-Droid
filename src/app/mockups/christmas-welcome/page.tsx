import type { Metadata } from "next";
import Link from "next/link";
import { VesperWelcomeCard } from "@/components/VesperWelcomeCard";

export const metadata: Metadata = {
  title: "Christmas welcome mockup — NSFW Droid",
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
      <MockupPanel />
    </div>
  );
}

function MockupPanel() {
  return (
    <div className="relative z-[1] mx-auto max-w-lg px-6 py-10 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#86EFAC]">
        Internal mockup
      </p>
      <h1 className="mt-2 text-xl font-black text-[#F0FDF4]">Christmas welcome card</h1>
      <p className="mt-2 text-sm text-[#BBF7D0]/80">
        Shown after age gate when the December theme is active. Elf pose is chipper + hat overlay
        until dedicated cutout art lands.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center rounded-full border border-[#22C55E]/50 px-6 text-sm font-bold text-[#DCFCE7]"
      >
        Back to home
      </Link>
    </div>
  );
}