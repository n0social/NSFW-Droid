import type { Metadata } from "next";
import { CommunityLinksPage } from "@/components/CommunityLinksPage";
import { hubPageMetadata } from "@/lib/hub-page-metadata";
import { siteTagline } from "@/lib/site";
import { isAgeVerifiedRequest } from "@/lib/age-verified-server";
import { getPublishedListingCount } from "@/lib/listings";
import { resolveThemeForRequest } from "@/lib/themes/preferences";
import { themeDecorUrls } from "@/lib/themes/asset-url";
import { resolveLayoutDecorForTheme } from "@/lib/themes/layout-decor";

export const dynamic = "force-dynamic";

export const metadata: Metadata = hubPageMetadata(
  "/links",
  "Community links",
  `${siteTagline} Curated outbound links to NSFW game catalogs, communities, and major animated, hentai, and SFM hubs.`,
);

export default async function CommunityLinksRoutePage() {
  const ageVerified = await isAgeVerifiedRequest();

  const { active } = await resolveThemeForRequest();
  const themeAssets = themeDecorUrls(active.id);
  const layoutDecor = resolveLayoutDecorForTheme(active);

  const listingCount = await getPublishedListingCount();

  return (
    <div className="relative min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <CommunityLinksPage
        layoutDecor={layoutDecor}
        ageVerified={ageVerified}
        listingCount={listingCount}
        themeAssets={themeAssets}
      />
    </div>
  );
}
