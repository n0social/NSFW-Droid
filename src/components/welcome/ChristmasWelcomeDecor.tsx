"use client";

import type { CSSProperties } from "react";

const LIGHT_COLORS = ["#DC2626", "#22C55E", "#FBBF24", "#3B82F6", "#F472B6", "#E9D5FF"] as const;

const BULB_COUNT = 14;

export function ChristmasWelcomeLights() {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-30 flex h-9 items-center justify-around px-2 sm:h-10"
      aria-hidden
    >
      <div className="absolute inset-x-3 top-[14px] h-[2px] rounded-full bg-[#166534]/80 sm:inset-x-4" />
      {Array.from({ length: BULB_COUNT }, (_, i) => (
        <span
          key={i}
          className="vesper-welcome-xmas-light relative z-10 h-3 w-3 rounded-full sm:h-3.5 sm:w-3.5"
          style={
            {
              backgroundColor: LIGHT_COLORS[i % LIGHT_COLORS.length],
              "--xmas-light-delay": `${(i % 6) * 0.18}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function ChristmasWelcomeSnow() {
  return (
    <>
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 bg-[linear-gradient(to_top,rgba(255,255,255,0.22)_0%,rgba(255,255,255,0.06)_55%,transparent_100%)]"
      aria-hidden
    />
    <div
      className="pointer-events-none absolute -bottom-1 left-0 right-0 z-20 h-8 rounded-b-[14px] bg-[linear-gradient(180deg,transparent_0%,rgba(248,250,252,0.35)_40%,rgba(248,250,252,0.55)_100%)]"
      aria-hidden
    />
    {[
      { left: "8%", size: 6, delay: "0s" },
      { left: "22%", size: 4, delay: "0.4s" },
      { left: "38%", size: 5, delay: "0.2s" },
      { left: "55%", size: 7, delay: "0.6s" },
      { left: "72%", size: 4, delay: "0.1s" },
      { left: "88%", size: 6, delay: "0.35s" },
    ].map((flake, i) => (
      <span
        key={i}
        className="vesper-welcome-snowflake pointer-events-none absolute bottom-3 z-25 rounded-full bg-white/70"
        style={
          {
            left: flake.left,
            width: flake.size,
            height: flake.size,
            "--snow-delay": flake.delay,
          } as CSSProperties
        }
        aria-hidden
      />
    ))}
    </>
  );
}

/** Placeholder until `vesper-elf-cutout.png` ships — hat/scarf overlay on chipper pose. */
export function VesperElfHatOverlay() {
  return (
    <svg
      className="pointer-events-none absolute left-[18%] top-[2%] z-30 w-[52%] drop-shadow-md sm:left-[16%] sm:top-[1%] sm:w-[48%]"
      viewBox="0 0 120 80"
      aria-hidden
    >
      <path
        d="M8 62 L60 8 L112 62 Z"
        fill="#DC2626"
        stroke="#B91C1C"
        strokeWidth="2"
      />
      <circle cx="60" cy="8" r="11" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
      <rect x="4" y="58" width="112" height="14" rx="4" fill="#F8FAFC" />
      <ellipse cx="60" cy="66" rx="38" ry="6" fill="#BBF7D0" opacity="0.85" />
    </svg>
  );
}