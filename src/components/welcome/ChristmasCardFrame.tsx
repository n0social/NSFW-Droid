"use client";

import type { CSSProperties, ReactNode } from "react";

const FRAME_SRC = "/themes/christmas/card-frame.png";

/** Wreath border — same copy/layout as default cards; only the decorative wrap changes. */
export function ChristmasCardFrame({
  children,
  className = "",
  contentClassName = "",
  inset = "clamp(2.75rem, 14%, 4.25rem) clamp(2rem, 11%, 3.25rem)",
}: {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  inset?: string;
}) {
  const pad: CSSProperties = { padding: inset };

  return (
    <div className={`relative w-full ${className}`}>
      <div className={`relative z-10 ${contentClassName}`} style={pad}>
        {children}
      </div>
      <div className="pointer-events-none absolute inset-0 z-20" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={FRAME_SRC}
          alt=""
          className="h-full w-full object-fill"
          decoding="async"
        />
      </div>
    </div>
  );
}