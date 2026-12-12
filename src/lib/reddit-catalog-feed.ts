import { and, desc } from "drizzle-orm";
import { listings } from "@/db/schema";
import { publicCatalogLinkStatus } from "@/lib/catalog-visibility";
import { safeCatalogQuery } from "@/lib/db-safe";
import { listingFirstSeenAtExpr } from "@/lib/new-listings";
import { listingGameUrl } from "@/lib/social/compose";
import { resolveListingCoverUrl } from "@/lib/social/cover-url";

export type RedditCatalogFeedItem = {
  id: string;
  slug: string;
  title: string;
  url: string;
  firstSeenAt: string;
  coverImageUrl: string | null;
  affiliateUrl: string | null;
};

export const REDDIT_CATALOG_FEED_DEFAULT_LIMIT = 40;
export const REDDIT_CATALOG_FEED_MAX_LIMIT = 100;

export function clampRedditCatalogFeedLimit(raw: string | null | undefined): number {
  const parsed = Number.parseInt(String(raw ?? ""), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return REDDIT_CATALOG_FEED_DEFAULT_LIMIT;
  return Math.min(parsed, REDDIT_CATALOG_FEED_MAX_LIMIT);
}

/** Recent catalog entries for Devvit (oldest-first so poll bots post in ingest order). */
export async function getRedditCatalogFeedItems(
  limit: number,
): Promise<{ items: RedditCatalogFeedItem[]; catalogUnavailable?: boolean }> {
  const empty: RedditCatalogFeedItem[] = [];
  const result = await safeCatalogQuery("getRedditCatalogFeedItems", empty, async (db) => {
    const rows = await db
      .select({
        slug: listings.slug,
        title: listings.title,
        coverImageUrl: listings.coverImageUrl,
        affiliateUrl: listings.affiliateUrl,
        firstSeenAt: listings.firstSeenAt,
        publishedAt: listings.publishedAt,
      })
      .from(listings)
      .where(publicCatalogLinkStatus())
      .orderBy(desc(listingFirstSeenAtExpr()))
      .limit(limit);

    const sorted = [...rows].sort((a, b) => {
      const aMs = (a.firstSeenAt ?? a.publishedAt)?.getTime() ?? 0;
      const bMs = (b.firstSeenAt ?? b.publishedAt)?.getTime() ?? 0;
      return aMs - bMs;
    });

    return sorted.map((row) => {
      const seen = row.firstSeenAt ?? row.publishedAt ?? new Date(0);
      return {
        id: row.slug,
        slug: row.slug,
        title: row.title.trim(),
        url: listingGameUrl(row.slug),
        firstSeenAt: seen.toISOString(),
        coverImageUrl: resolveListingCoverUrl(row.coverImageUrl),
        affiliateUrl: row.affiliateUrl?.trim() || null,
      };
    });
  });

  if (!result.ok) {
    return { items: result.data, catalogUnavailable: true };
  }
  return { items: result.data };
}