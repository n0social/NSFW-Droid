import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { GameDetailPage } from "@/components/GameDetailPage";
import { isAgeVerifiedRequest } from "@/lib/age-verified-server";
import { BLUR_COVERS_COOKIE, parseBlurCovers } from "@/lib/cookies";
import {
  getPublishedListingBySlug,
  getSimilarListings,
  getTagsForListingDetail,
  listingMetaDescription,
} from "@/lib/listing-detail";
import { buildGamePageJsonLd } from "@/lib/listing-json-ld";
import { gameListingPath } from "@/lib/listing-routes";
import { getPublishedListingCount } from "@/lib/listings";
import { displayListingTitle, listingCoverImageAlt } from "@/lib/listing-display";
import { seoKeywordsWith, siteName, siteTagline } from "@/lib/site";
import { resolveThemeForRequest } from "@/lib/themes/preferences";
import { themeDecorUrls } from "@/lib/themes/asset-url";
/** Keep in sync with `CATALOG_PAGE_REVALIDATE_SECONDS` in `src/lib/catalog-revalidate.ts` (Next.js requires a literal). */
export const revalidate = 3600;

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getPublishedListingBySlug(slug);
  if (!listing) {
    return { title: "Game not found", robots: { index: false, follow: false } };
  }

  const tags = await getTagsForListingDetail(listing.id);
  const title = displayListingTitle(listing.title);
  const tagLabels = tags.map((t) => t.label);
  const description = listingMetaDescription(listing, tagLabels);
  const path = gameListingPath(listing.slug);
  const cover = listing.coverImageUrl?.trim();
  const images = cover ? [{ url: cover, alt: listingCoverImageAlt(title) }] : undefined;
  const tagSlugs = tags.map((t) => t.slug);
  const keywords = seoKeywordsWith(
    title,
    ...tagLabels,
    ...tagSlugs,
    ...tagLabels.map((label) => `${label} games`),
  );

  return {
    title,
    description,
    keywords,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} · ${siteName} — ${siteTagline}`,
      description,
      url: path,
      type: "website",
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title,
      description,
      images: cover ? [cover] : undefined,
    },
  };
}

export default async function GameListingPage({ params }: PageProps) {
  const { slug } = await params;
  const listing = await getPublishedListingBySlug(slug);
  if (!listing) notFound();

  const jar = await cookies();
  const ageVerified = await isAgeVerifiedRequest();
  const blurCovers = parseBlurCovers(jar.get(BLUR_COVERS_COOKIE)?.value);

  const tags = await getTagsForListingDetail(listing.id);
  const tagLabels = tags.map((t) => t.label);
  const description = listingMetaDescription(listing, tagLabels);
  const jsonLd = buildGamePageJsonLd(listing, description, tags);
  const similarGames = await getSimilarListings(listing.id);
  const listingCount = await getPublishedListingCount();
  const { active } = await resolveThemeForRequest();
  const themeAssets = themeDecorUrls(active.id);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <GameDetailPage
        listing={listing}
        tags={tags}
        similarGames={similarGames}
        storeDescription={listing.storeDescription}
        ageVerified={ageVerified}
        blurCovers={blurCovers}
        listingCount={listingCount}
        themeAssets={themeAssets}
      />
    </>
  );
}
