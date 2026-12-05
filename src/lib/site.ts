export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://www.nsfwdroid.com";

export const siteName = "NSFW Droid";

/** Primary brand motto (display copy). */
export const siteTagline = "#1 Site for NSFW Web & Mobile Gaming";

/** Hyphenated phrase for SEO keywords and URL slugs (no `#`). */
export const siteTaglineSlug = "nsfw-web-mobile-gaming";

export const siteDefaultTitle = `${siteName} — ${siteTagline}`;

export const siteMetaDescription = `${siteTagline} Curated listings for web, Android, Windows, Mac, Linux, and browser — outbound links to official itch.io and Steam storefronts only.`;

export const siteKeywords = [
  siteTaglineSlug,
  "NSFW web games",
  "NSFW mobile games",
  "adult games",
  "NSFW games",
  "itch.io",
  "Steam",
] as const;

/** Default Open Graph / Twitter card image (1200×630) for pages without a custom image. */
export const defaultOgImagePath = "/og-default.png";

export const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "";