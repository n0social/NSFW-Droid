import { NextResponse } from "next/server";
import {
  clampRedditCatalogFeedLimit,
  getRedditCatalogFeedItems,
} from "@/lib/reddit-catalog-feed";

export const dynamic = "force-dynamic";

/** Public JSON feed for r/NSFWDroidHub Devvit catalog bot (no auth). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const limit = clampRedditCatalogFeedLimit(url.searchParams.get("limit"));
  const { items, catalogUnavailable } = await getRedditCatalogFeedItems(limit);

  const body = {
    version: 1,
    generatedAt: new Date().toISOString(),
    limit,
    catalogUnavailable: catalogUnavailable === true,
    items: items.map((item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      url: item.url,
      coverImageUrl: item.coverImageUrl,
      affiliateUrl: item.affiliateUrl,
      publishedAt: item.firstSeenAt,
      firstSeenAt: item.firstSeenAt,
    })),
  };

  return NextResponse.json(body, {
    status: catalogUnavailable ? 503 : 200,
    headers: {
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
    },
  });
}