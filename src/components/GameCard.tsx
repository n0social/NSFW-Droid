"use client";

import Link from "next/link";
import { gameListingPath } from "@/lib/listing-routes";
import { useEffect, useRef, useState } from "react";
import type { Listing } from "@/db/schema";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFavoritesContext } from "@/components/favorites/FavoritesProvider";
import type { ThemeDecorFiles } from "@/lib/themes/asset-url";
import { ThemeAssetImage } from "@/components/theme/ThemeAssetImage";
import { displayListingTitle, listingCoverImageAlt } from "@/lib/listing-display";
import { OutboundPlayLink } from "@/components/OutboundPlayLink";
import { listingHasAffiliateLink } from "@/lib/outbound-link";
import { activeSalePercent } from "@/lib/sale-badge";
import { SaleStandee } from "@/components/SaleStandee";
import {
  VESPER_COVER_FALLBACK_ALT,
  VESPER_COVER_FALLBACK_SRC,
} from "@/lib/listing-cover-fallback";

const gradients = [
  "linear-gradient(145deg, #4a1d6a 0%, #C026D3 45%, #14061C 100%)",
  "linear-gradient(145deg, #2d1b4e 0%, #FF4D8D 50%, #241033 100%)",
  "linear-gradient(160deg, #1a3a4a 0%, #7c3aed 40%, #14061C 100%)",
];

type Props = {
  game: Listing;
  index: number;
  rank?: number;
  wide?: boolean;
  layout?: "rail" | "grid";
  blur: boolean;
  /** When false, the card is behind the age gate and must not record an impression. */
  ageVerified?: boolean;
  themeAssets?: ThemeDecorFiles | null;
};

function platformLabel(game: Listing) {
  const plats = (game.platforms ?? []).join(" · ") || "PC";
  const src =
    game.source === "steam"
      ? "Steam"
      : game.source === "manual"
        ? "Curated"
        : game.source === "developer_form"
          ? "Developer"
          : game.source === "affiliate_export"
            ? "Partner"
            : "itch.io";
  return `${plats} · ${src}`;
}

export function GameCard({
  game,
  index,
  rank,
  wide,
  layout = "rail",
  blur,
  ageVerified = false,
  themeAssets,
}: Props) {
  const w =
    layout === "grid"
      ? "w-full"
      : wide
        ? "w-[min(48vw,220px)] md:w-[200px]"
        : "w-[min(42vw,168px)] md:w-[140px]";
  const h =
    layout === "grid"
      ? "aspect-[3/4] w-full"
      : wide
        ? "h-[min(52vw,220px)] md:h-[200px]"
        : "h-[min(50vw,180px)] md:h-[168px]";
  const { user, configured: authConfigured } = useAuth();
  const { favoriteIds, toggleFavorite } = useFavoritesContext();
  const cardRef = useRef<HTMLDivElement>(null);
  const [coverFailed, setCoverFailed] = useState(false);
  const [signInPrompt, setSignInPrompt] = useState(false);
  const coverUrl = game.coverImageUrl?.trim() || null;
  const showStoreCover = Boolean(coverUrl) && !coverFailed;
  const showFallbackCover = !showStoreCover;

  useEffect(() => {
    setCoverFailed(false);
  }, [coverUrl]);

  useEffect(() => {
    if (!ageVerified) return;
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    let sent = false;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some(
          (entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5,
        );
        if (!visible || sent) return;
        sent = true;
        observer.disconnect();
        fetch("/api/analytics/view", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ listing_id: game.id, path: "/" }),
        }).catch(() => {});
      },
      { threshold: [0.5] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ageVerified, game.id]);

  const favorited = Boolean(user) && favoriteIds.has(game.id);
  const gradient = gradients[index % gradients.length];
  const showFavoriteControl = Boolean(user);
  const displayTitle = displayListingTitle(game.title);
  const showAffiliateDisclosure = listingHasAffiliateLink(game);
  const onSale = activeSalePercent(game) != null;

  return (
    <div
      ref={cardRef}
      className={`${w} ${layout === "rail" ? "shrink-0 snap-start" : ""} overflow-hidden rounded-2xl shadow-[0_10px_28px_rgba(0,0,0,0.45)] bg-[#241033] relative`}
    >
      {showFavoriteControl && (
        <button
          type="button"
          aria-label={favorited ? "Remove from favorites" : "Add to favorites"}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void toggleFavorite(game.id);
          }}
          className="absolute right-2 top-2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-base leading-none hover:bg-black/60"
        >
          {favorited ? "♥" : "♡"}
        </button>
      )}
      {authConfigured && !user && (
        <button
          type="button"
          aria-label="Sign in to save favorites"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setSignInPrompt(true);
          }}
          className="absolute right-2 top-2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-base leading-none text-[#E9D5FF]/90 hover:bg-black/60"
        >
          ♡
        </button>
      )}
      {signInPrompt && (
        <div
          role="status"
          className="absolute inset-x-2 top-11 z-30 rounded-lg border border-[#C026D3]/50 bg-[#14061C]/95 px-2 py-1.5 text-center text-[9px] font-bold leading-snug text-[#F9A8D4] shadow-lg"
        >
          <Link href="/sign-in" className="underline hover:text-[#FFF1F7]">
            Sign in
          </Link>{" "}
          to save favorites.
        </div>
      )}
      <Link href={gameListingPath(game.slug)} className="block">
        <div
          className={`relative ${h}`}
          style={{ background: showStoreCover || showFallbackCover ? "#14061C" : gradient }}
        >
          {showStoreCover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverUrl!}
              alt={listingCoverImageAlt(displayTitle)}
              className={`absolute inset-0 h-full w-full object-cover transition-[filter] duration-300 ${blur ? "blur-xl scale-105" : ""}`}
              loading="lazy"
              decoding="async"
              onError={() => setCoverFailed(true)}
            />
          )}
          {showFallbackCover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={VESPER_COVER_FALLBACK_SRC}
              alt={VESPER_COVER_FALLBACK_ALT}
              className={`absolute inset-0 h-full w-full object-cover object-top transition-[filter] duration-300 ${blur ? "blur-xl scale-105" : ""}`}
              loading="lazy"
              decoding="async"
            />
          )}
          {rank !== undefined && (
            <span
              className="absolute left-2 top-2 z-10 flex h-7 min-w-7 items-center justify-center rounded-lg text-xs font-black shadow-md overflow-hidden"
              style={{
                background:
                  rank === 1 ? "#FBBF24" : rank === 2 ? "#E5E7EB" : rank === 3 ? "#D97706" : "#C026D3",
                color: rank === 2 ? "#14061C" : "#FFF1F7",
              }}
            >
              {themeAssets && rank <= 3 ? (
                <ThemeAssetImage
                  src={themeAssets.badge}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover opacity-35"
                />
              ) : null}
              <span className="relative z-[1]">#{rank}</span>
            </span>
          )}
          <div
            className={`absolute inset-0 z-[1] flex items-end p-3 transition-[filter] duration-300 ${blur && showFallbackCover ? "blur-xl scale-105" : ""}`}
          >
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#14061Cee] via-transparent to-transparent"
              aria-hidden
            />
            <span
              className={`relative z-10 text-xs font-extrabold leading-tight text-[#FFF1F7] line-clamp-3 drop-shadow-md ${onSale ? "pr-14" : ""}`}
            >
              {displayTitle}
            </span>
          </div>
          {blur && (
            <span className="absolute right-2 top-2 z-20 rounded-full bg-black/50 px-2 py-0.5 text-[9px] font-bold text-[#F9A8D4]">
              Blurred
            </span>
          )}
        </div>
        <div className="px-2.5 py-2 text-[10px] font-bold text-[#E9D5FF]">
          <span className="block truncate">{platformLabel(game)}</span>
          {showAffiliateDisclosure && (
            <span className="mt-0.5 block truncate text-[9px] font-semibold text-[#E9D5FF]/55">
              Affiliate
            </span>
          )}
        </div>
      </Link>
      {onSale ? <SaleStandee size={layout === "grid" ? "grid" : "rail"} /> : null}
      <OutboundPlayLink
        listing={game}
        href={`/api/go/${game.id}`}
        onClick={(e) => e.stopPropagation()}
        ageVerified={ageVerified ?? false}
        className={`absolute bottom-2 z-20 rounded-full bg-[#C026D3] px-2.5 py-1 text-[9px] font-black text-[#FFF1F7] shadow-md hover:bg-[#FF4D8D] ${onSale ? "left-2" : "right-2"}`}
        aria-label={`Play ${displayTitle} on store`}
      >
        Play
      </OutboundPlayLink>
    </div>
  );
}
