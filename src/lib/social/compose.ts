import { siteTagline, siteUrl } from "@/lib/site";

export type SocialPostPayload = {
  title: string;
  slug: string;
  url: string;
  coverImageUrl: string | null;
  affiliateUrl: string | null;
};

export function listingGameUrl(slug: string): string {
  return `${siteUrl}/game/${slug}`;
}

export function buildSocialPostPayload(input: {
  title: string;
  slug: string;
  coverImageUrl: string | null;
  affiliateUrl: string | null;
}): SocialPostPayload {
  return {
    title: input.title.trim(),
    slug: input.slug,
    url: listingGameUrl(input.slug),
    coverImageUrl: input.coverImageUrl?.trim() || null,
    affiliateUrl: input.affiliateUrl?.trim() || null,
  };
}

const graphemeSegmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

/** Bluesky post limit is 300 graphemes (not UTF-16 code units). */
export function graphemeLength(text: string): number {
  if (!graphemeSegmenter) return [...text].length;
  let n = 0;
  for (const _ of graphemeSegmenter.segment(text)) n += 1;
  return n;
}

export function truncateToGraphemes(text: string, maxGraphemes: number): string {
  if (maxGraphemes <= 0) return "";
  if (!graphemeSegmenter) {
    return [...text].slice(0, maxGraphemes).join("");
  }
  let n = 0;
  let out = "";
  for (const { segment } of graphemeSegmenter.segment(text)) {
    if (n >= maxGraphemes) break;
    out += segment;
    n += 1;
  }
  return out;
}

/** Mastodon status text (500 char limit on many instances; keep concise). */
export function formatMastodonStatus(payload: SocialPostPayload): string {
  const lines: string[] = [payload.title, "", payload.url];
  if (payload.affiliateUrl) {
    lines.push("", "Affiliate link on our catalog page.");
  }
  const tags = pickHashtags(payload.title);
  if (tags.length) {
    lines.push("", tags.join(" "));
  }
  let text = lines.join("\n");
  if (text.length > 480) {
    const shortTitle =
      payload.title.length > 120 ? `${payload.title.slice(0, 117)}…` : payload.title;
    text = [shortTitle, "", payload.url, tags.length ? `\n${tags.join(" ")}` : ""]
      .filter(Boolean)
      .join("\n");
  }
  return text;
}

const BLUESKY_MAX_GRAPHEMES = 300;

/** Bluesky post text — catalog body plus site CTA, 300 grapheme cap. */
export function formatBlueskyPost(payload: SocialPostPayload): string {
  const cta = formatCatalogCtaLine();
  const mastodon = formatMastodonStatus(payload);
  let text = [mastodon, "", cta].join("\n");
  if (graphemeLength(text) <= BLUESKY_MAX_GRAPHEMES) {
    return text;
  }

  const tags = pickHashtags(payload.title);
  const tagLine = tags.length ? `\n${tags.join(" ")}` : "";
  const affiliateLine = payload.affiliateUrl ? "\n\nAffiliate link on our catalog page." : "";
  const url = payload.url;
  const ctaBlock = `\n\n${cta}`;
  const overhead =
    graphemeLength(url) +
    graphemeLength(affiliateLine) +
    graphemeLength(tagLine) +
    graphemeLength(ctaBlock) +
    2;
  const titleBudget = Math.max(20, BLUESKY_MAX_GRAPHEMES - overhead - 1);
  let title = payload.title.trim();
  if (graphemeLength(title) > titleBudget) {
    title = `${truncateToGraphemes(title, titleBudget - 1)}…`;
  }
  text = [title, "", url, affiliateLine, tagLine, "", cta].filter(Boolean).join("\n").trim();
  if (graphemeLength(text) > BLUESKY_MAX_GRAPHEMES) {
    text = truncateToGraphemes(text, BLUESKY_MAX_GRAPHEMES - 1) + "…";
  }
  return text;
}

const HASHTAG_RULES: { pattern: RegExp; tag: string }[] = [
  { pattern: /\bvisual\s*novel\b/i, tag: "#visualnovel" },
  { pattern: /\brpg\b/i, tag: "#nsfwrpg" },
  { pattern: /\byuri\b/i, tag: "#yuri" },
  { pattern: /\byaoi\b/i, tag: "#yaoi" },
  { pattern: /\bfurry\b/i, tag: "#furry" },
];

function pickHashtags(title: string): string[] {
  const tags = new Set<string>(["#nsfwgames", "#nsfw"]);
  for (const rule of HASHTAG_RULES) {
    if (rule.pattern.test(title)) tags.add(rule.tag);
  }
  return [...tags];
}

/** Same copy for manual Pillowfort posts until an API adapter exists. */
export function formatPillowfortBody(payload: SocialPostPayload): string {
  return formatMastodonStatus(payload);
}

/** Default CTA line for catalog posts (`{siteUrl}` replaced at render time). */
export const DEFAULT_CATALOG_CTA_TEMPLATE =
  "Browse more NSFW web & mobile games at {siteUrl}";

export function formatCatalogCtaLine(
  siteUrlOverride?: string,
  template?: string,
): string {
  const base = (siteUrlOverride ?? siteUrl).replace(/\/$/, "");
  const tpl = template?.trim() || DEFAULT_CATALOG_CTA_TEMPLATE;
  return tpl.replace(/\{siteUrl\}/g, base);
}

/**
 * Mastodon status text plus site motto and catalog CTA — used for Reddit comments
 * (link posts have no body on Reddit).
 */
export function formatCatalogSocialBody(
  payload: SocialPostPayload,
  options?: {
    siteMotto?: string;
    siteUrl?: string;
    ctaTemplate?: string;
  },
): string {
  const mastodon = formatMastodonStatus(payload);
  const motto = options?.siteMotto?.trim() || siteTagline;
  const cta = formatCatalogCtaLine(options?.siteUrl, options?.ctaTemplate);
  return [mastodon, "", motto, "", cta].join("\n");
}

/** Reddit link post — title max 300 chars. */
export function formatRedditLinkPost(payload: SocialPostPayload): {
  title: string;
  url: string;
} {
  const suffix = " · NSFW Droid";
  let title = payload.title.trim();
  const max = 300 - suffix.length;
  if (title.length > max) title = `${title.slice(0, max - 1)}…`;
  return { title: `${title}${suffix}`, url: payload.url };
}
