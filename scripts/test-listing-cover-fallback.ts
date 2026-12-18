import {
  VESPER_COVER_FALLBACK_SRC,
  artworkSourceForStoredCover,
  isVesperCoverFallbackUrl,
  resolveIngestCoverImageUrl,
} from "../src/lib/listing-cover-fallback";

if (!isVesperCoverFallbackUrl(VESPER_COVER_FALLBACK_SRC)) {
  throw new Error("expected vesper path to match fallback helper");
}
if (isVesperCoverFallbackUrl("https://img.itch.zone/x.jpg")) {
  throw new Error("itch url should not match vesper fallback");
}

if (resolveIngestCoverImageUrl("https://img.itch.zone/x.jpg") !== "https://img.itch.zone/x.jpg") {
  throw new Error("resolveIngest should keep store url");
}
if (resolveIngestCoverImageUrl(null) !== VESPER_COVER_FALLBACK_SRC) {
  throw new Error("resolveIngest should use vesper when store missing");
}

if (artworkSourceForStoredCover("https://img.itch.zone/x.jpg") !== "store_capsule") {
  throw new Error("expected store_capsule for remote cover");
}
if (artworkSourceForStoredCover(VESPER_COVER_FALLBACK_SRC) !== "typographic") {
  throw new Error("expected typographic for vesper fallback");
}

console.log("test-listing-cover-fallback: ok");