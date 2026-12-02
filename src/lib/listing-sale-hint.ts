import type { Listing } from "@/db/schema";

/** True when listing title suggests a store sale (brackets / promo text). */
export function listingLooksOnSale(game: Listing): boolean {
  const title = game.title ?? "";
  if (/\[([^\]]*(?:\bsale\b|%\s*off)[^\]]*)\]/i.test(title)) return true;
  if (/\b(on\s+)?sale\b/i.test(title) && /\[\s*[^\]]+\s*\]/.test(title)) return true;
  return false;
}