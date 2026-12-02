import type { Metadata } from "next";
import Link from "next/link";
import { AgeGate } from "@/components/AgeGate";

export const metadata: Metadata = {
  title: "Christmas age gate mockup",
  robots: { index: false, follow: false },
};

export default function ChristmasAgeGateMockupPage() {
  return (
    <main className="min-h-screen bg-[#14061C]">
      <AgeGate open themeId="christmas" previewChristmas />
      <p className="relative z-[1] px-6 pt-6 text-center text-xs text-[#E9D5FF]/70">
        <Link href="/mockups/christmas-welcome" className="underline">
          Back to welcome + gate mockup
        </Link>
      </p>
    </main>
  );
}