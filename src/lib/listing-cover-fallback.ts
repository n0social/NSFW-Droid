import type { Listing } from "@/db/schema";

/** Shown when a listing has no store cover or the itch/Steam image fails to load. */
export const VESPER_COVER_FALLBACK_SRC = "/mascot/vesper/vesper-bikini-cover-fallback.jpg";

export const VESPER_COVER_FALLBACK_ALT =
  "Vesper, NSFW Droid mascot, in a pink and purple bikini on a dark catalog background.";

export function isVesperCoverFallbackUrl(
  coverImageUrl: string | null | undefined,
): boolean {
  const raw = coverImageUrl?.trim();
  if (!raw) return false;
  return raw === VESPER_COVER_FALLBACK_SRC || raw.endsWith("vesper-bikini-cover-fallback.jpg");
}

/** Stored `artwork_source` for catalog rows using our mascot fallback path. */
export function artworkSourceForStoredCover(
  coverImageUrl: string | null | undefined,
): Listing["artworkSource"] {
  if (isVesperCoverFallbackUrl(coverImageUrl)) return "typographic";
  const raw = coverImageUrl?.trim();
  if (!raw) return "typographic";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return "store_capsule";
  return "typographic";
}

export function resolveIngestCoverImageUrl(storeCoverUrl: string | null | undefined): string {
  const store = storeCoverUrl?.trim();
  if (store) return store;
  return VESPER_COVER_FALLBACK_SRC;
}