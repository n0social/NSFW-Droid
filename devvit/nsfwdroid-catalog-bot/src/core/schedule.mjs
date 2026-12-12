export function buildPollingCron(pollMinutes) {
  if (pollMinutes >= 60) {
    const hours = Math.max(1, Math.floor(pollMinutes / 60));
    if (hours >= 24) return "0 12,18 * * *";
    return `0 */${Math.min(hours, 12)} * * *`;
  }
  return `*/${pollMinutes} * * * *`;
}

export function normalizeString(value) {
  if (value == null) return "";
  return String(value).trim();
}

export function normalizeSubredditName(value) {
  let text = normalizeString(value);
  if (!text) return "";
  text = text.replace(/^\/?r\//i, "");
  const userMatch = text.match(/^\/?u\/(.+)$/i);
  if (userMatch) text = `u_${String(userMatch[1] || "").trim()}`;
  return text.trim();
}

/** Explicit mod setting, else subreddit where the app is installed (request context). */
export function resolveTargetSubreddit(settingValue, installSubredditName) {
  return normalizeSubredditName(settingValue) || normalizeSubredditName(installSubredditName);
}

export function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return parsed;
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}