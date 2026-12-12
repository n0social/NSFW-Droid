const DEFAULT_SUFFIX = "· NSFW Droid";
const DEFAULT_MAX_TITLE_CHARS = 300;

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

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return parsed;
}