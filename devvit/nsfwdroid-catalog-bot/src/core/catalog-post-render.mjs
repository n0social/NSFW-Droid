const DEFAULT_SUFFIX = "· NSFW Droid";
const DEFAULT_MAX_TITLE_CHARS = 300;
/** Keep in sync with `siteTagline` in src/lib/site.ts */
export const DEFAULT_SITE_MOTTO = "#1 Site for NSFW Web & Mobile Gaming";
export const DEFAULT_SITE_URL = "https://www.nsfwdroid.com";
/** Keep in sync with `DEFAULT_CATALOG_CTA_TEMPLATE` in src/lib/social/compose.ts */
export const DEFAULT_CATALOG_CTA_TEMPLATE =
  "Browse more NSFW web & mobile games at {siteUrl}";

const HASHTAG_RULES = [
  { pattern: /\bvisual\s*novel\b/i, tag: "#visualnovel" },
  { pattern: /\brpg\b/i, tag: "#nsfwrpg" },
  { pattern: /\byuri\b/i, tag: "#yuri" },
  { pattern: /\byaoi\b/i, tag: "#yaoi" },
  { pattern: /\bfurry\b/i, tag: "#furry" },
];

/**
 * @param {{ title: string; url: string }} entry
 * @param {{ titleSuffix?: string; maxTitleChars?: number }} options
 * @returns {{ title: string; url: string }}
 */
export function renderCatalogLinkPost(entry, options = {}) {
  const suffix = String(options.titleSuffix ?? DEFAULT_SUFFIX).trim();
  const maxTitleChars = parsePositiveInt(options.maxTitleChars, DEFAULT_MAX_TITLE_CHARS);
  let title = String(entry.title || "").trim();
  const url = String(entry.url || "").trim();

  if (suffix) {
    const maxBody = maxTitleChars - suffix.length - 1;
    if (title.length > maxBody) {
      title = `${title.slice(0, Math.max(0, maxBody - 1)).trimEnd()}…`;
    }
    title = `${title} ${suffix}`.trim();
  } else if (title.length > maxTitleChars) {
    title = `${title.slice(0, maxTitleChars - 1).trimEnd()}…`;
  }

  return { title, url };
}

/**
 * @param {{ title: string; url: string; affiliateUrl?: string | null; coverImageUrl?: string | null }} payload
 * @param {{ siteUrl?: string; siteMotto?: string; ctaTemplate?: string }} [options]
 */
export function formatMastodonStyleStatus(payload) {
  const lines = [String(payload.title || "").trim(), "", String(payload.url || "").trim()];
  if (payload.affiliateUrl) {
    lines.push("", "Affiliate link on our catalog page.");
  }
  const tags = pickHashtags(payload.title);
  if (tags.length) {
    lines.push("", tags.join(" "));
  }
  let text = lines.join("\n");
  if (text.length > 480) {
    const title = String(payload.title || "").trim();
    const shortTitle = title.length > 120 ? `${title.slice(0, 117)}…` : title;
    text = [shortTitle, "", payload.url, tags.length ? `\n${tags.join(" ")}` : ""].filter(Boolean).join("\n");
  }
  return text;
}

/**
 * @param {{ title: string; url: string; affiliateUrl?: string | null; coverImageUrl?: string | null }} payload
 * @param {{ siteUrl?: string; siteMotto?: string; ctaTemplate?: string; catalogCtaTemplate?: string }} [options]
 */
export function formatCatalogSocialBody(payload, options = {}) {
  const mastodon = formatMastodonStyleStatus(payload, options);
  const motto = String(options.siteMotto ?? DEFAULT_SITE_MOTTO).trim();
  const ctaTemplate = options.ctaTemplate ?? options.catalogCtaTemplate;
  const cta = formatCatalogCtaLine(options.siteUrl, ctaTemplate);
  return [mastodon, "", motto, "", cta].join("\n");
}

export function formatCatalogCtaLine(siteUrlOverride, template) {
  const base = normalizeSiteUrl(siteUrlOverride);
  const tpl = String(template ?? DEFAULT_CATALOG_CTA_TEMPLATE).trim() || DEFAULT_CATALOG_CTA_TEMPLATE;
  return tpl.replace(/\{siteUrl\}/g, base);
}

/**
 * Link post title + catalog-page URL, with Mastodon-mirror comment (motto + site CTA).
 *
 * @param {{ title: string; url: string; affiliateUrl?: string | null; coverImageUrl?: string | null }} entry
 * @param {{ titleSuffix?: string; siteUrl?: string; siteMotto?: string; catalogCtaTemplate?: string }} [options]
 * @returns {{ title: string; url: string; commentText: string; coverImageUrl: string | null }}
 */
export function renderCatalogPost(entry, options = {}) {
  const siteUrl = normalizeSiteUrl(options.siteUrl);
  const { title, url } = renderCatalogLinkPost(entry, { titleSuffix: options.titleSuffix });
  const coverImageUrl = resolveCoverImageUrl(entry.coverImageUrl, siteUrl);
  const payload = {
    title: String(entry.title || "").trim(),
    url,
    affiliateUrl: entry.affiliateUrl?.trim() || null,
    coverImageUrl,
  };
  let commentText = formatCatalogSocialBody(payload, {
    siteUrl,
    siteMotto: options.siteMotto,
    ctaTemplate: options.catalogCtaTemplate,
  });
  if (coverImageUrl) {
    const alt = payload.title.replace(/[\[\]]/g, "").slice(0, 200) || "cover";
    commentText = `![${alt}](${coverImageUrl})\n\n${commentText}`;
  }
  return { title, url, commentText, coverImageUrl };
}

function pickHashtags(title) {
  const tags = new Set(["#nsfwgames", "#nsfw"]);
  const text = String(title || "");
  for (const rule of HASHTAG_RULES) {
    if (rule.pattern.test(text)) tags.add(rule.tag);
  }
  return [...tags];
}

function resolveCoverImageUrl(raw, siteUrl) {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  if (value.startsWith("//")) return `https:${value}`;
  const base = normalizeSiteUrl(siteUrl);
  const path = value.startsWith("/") ? value : `/${value}`;
  return `${base}${path}`;
}

function normalizeSiteUrl(value) {
  const raw = String(value ?? DEFAULT_SITE_URL).trim() || DEFAULT_SITE_URL;
  return raw.replace(/\/$/, "");
}

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return parsed;
}