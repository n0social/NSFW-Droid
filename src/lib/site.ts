export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://www.nsfwdroid.com";

export const siteName = "NSFW Droid";

/** Primary brand motto (display copy). */
export const siteTagline = "#1 Site for NSFW Web & Mobile Gaming";

/** Hyphenated phrase for SEO keywords and URL slugs (no `#`). */
export const siteTaglineSlug = "nsfw-web-mobile-gaming";

export const siteDefaultTitle = `${siteName} — ${siteTagline}`;

export const siteMetaDescription = `${siteTagline} Curated listings for web, Android, Windows, Mac, Linux, and browser — outbound links to official itch.io and Steam storefronts only.`;

/** Motto without leading `#` — safe for meta keywords. */
export const siteTaglineKeyword = siteTagline.replace(/^#\s*/, "");

export const siteKeywords = [
  siteTaglineKeyword,
  siteTaglineSlug,
  "#1 NSFW gaming",
  "NSFW web games",
  "NSFW mobile games",
  "NSFW web and mobile gaming",
  "adult games",
  "NSFW games",
  "hentai games",
  "visual novel",
  "itch.io",
  "Steam",
] as const;

/** Site-wide keywords plus page-specific terms (deduped, order preserved). */
export function seoKeywordsWith(...extra: string[]): string[] {
  const normalized = extra
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return [...new Set([...siteKeywords, ...normalized])];
}

/** Default Open Graph / Twitter card image (1200×630) for pages without a custom image. */
export const defaultOgImagePath = "/og-default.png";

export const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "";