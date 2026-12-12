export type SocialPlatform = "mastodon" | "pillowfort" | "reddit" | "bluesky";

function parseEnvBool(value: string | undefined, defaultValue = false): boolean {
  if (value === undefined || value === "") return defaultValue;
  const v = value.trim().toLowerCase();
  if (v === "1" || v === "true" || v === "yes") return true;
  if (v === "0" || v === "false" || v === "no") return false;
  return defaultValue;
}

export function isSocialEnqueueEnabled(): boolean {
  if (parseEnvBool(process.env.SOCIAL_ENQUEUE_ENABLED, false)) return true;
  if (isMastodonSocialEnabled()) return true;
  if (isPillowfortSocialEnabled()) return true;
  if (isRedditSocialEnabled()) return true;
  if (isBlueskySocialEnabled()) return true;
  return parseEnvBool(process.env.SOCIAL_MASTODON_ENQUEUE, false);
}

export function isBlueskySocialEnabled(): boolean {
  return (
    parseEnvBool(process.env.SOCIAL_BLUESKY_ENABLED, false) &&
    Boolean(blueskyIdentifier()) &&
    Boolean(process.env.BLUESKY_APP_PASSWORD?.trim())
  );
}

export function blueskyIdentifier(): string {
  const handle = process.env.BLUESKY_HANDLE?.trim();
  if (handle) return handle;
  return process.env.BLUESKY_IDENTIFIER?.trim() ?? "";
}

export function blueskyServiceUrl(): string {
  const raw = process.env.BLUESKY_SERVICE_URL?.trim().replace(/\/$/, "");
  return raw || "https://bsky.social";
}

/** Attach listing cover image to Bluesky posts. Set to 0 to disable. */
export function blueskyAttachCover(): boolean {
  return parseEnvBool(process.env.BLUESKY_ATTACH_COVER, true);
}

export function isMastodonSocialEnabled(): boolean {
  return (
    parseEnvBool(process.env.SOCIAL_MASTODON_ENABLED, false) &&
    Boolean(process.env.MASTODON_INSTANCE_URL?.trim()) &&
    Boolean(process.env.MASTODON_ACCESS_TOKEN?.trim())
  );
}

export function isPillowfortSocialEnabled(): boolean {
  return parseEnvBool(process.env.PILLOWFORT_ENABLED, false);
}

export function isRedditSocialEnabled(): boolean {
  return (
    parseEnvBool(process.env.REDDIT_ENABLED, false) &&
    Boolean(process.env.REDDIT_CLIENT_ID?.trim()) &&
    Boolean(process.env.REDDIT_CLIENT_SECRET?.trim()) &&
    Boolean(process.env.REDDIT_REFRESH_TOKEN?.trim()) &&
    Boolean(redditHomeSubreddit())
  );
}

export function redditHomeSubreddit(): string {
  return (process.env.REDDIT_HOME_SUBREDDIT ?? "NSFWDroidHub")
    .trim()
    .replace(/^r\//i, "");
}

/** Extra subs (allowlist). Home sub is always enqueued separately. */
export function redditCrosspostSubreddits(): string[] {
  const raw = process.env.REDDIT_CROSSPOST_SUBREDDITS?.trim();
  if (!raw) return [];
  const home = redditHomeSubreddit().toLowerCase();
  return raw
    .split(",")
    .map((s) => s.trim().replace(/^r\//i, ""))
    .filter((s) => s.length > 0 && s.toLowerCase() !== home);
}

export function redditMaxCrosspostsPerDay(): number {
  const n = Number(process.env.REDDIT_MAX_CROSSPOSTS_PER_DAY ?? "1");
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 1;
}

export function redditUserAgent(): string {
  const custom = process.env.REDDIT_USER_AGENT?.trim();
  if (custom) return custom;
  const user = process.env.REDDIT_USERNAME?.trim() ?? "nsfwdroid";
  return `web:NSFWDroid/1.0 (catalog bot; /u/${user})`;
}

export function socialRedditMaxPerDay(): number {
  const n = Number(process.env.SOCIAL_REDDIT_MAX_PER_DAY ?? process.env.SOCIAL_MAX_PER_DAY ?? "5");
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 5;
}

export function socialMaxPerIngest(): number {
  const n = Number(process.env.SOCIAL_MAX_PER_INGEST ?? "3");
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 3;
}

export function socialMaxPerDay(): number {
  const n = Number(process.env.SOCIAL_MAX_PER_DAY ?? "15");
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 15;
}

export function socialDrainLimitPerRun(): number {
  const n = Number(process.env.SOCIAL_DRAIN_LIMIT ?? "10");
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 10;
}

/** Only consider listings first seen within this window (hours). */
export function socialEnqueueWindowHours(): number {
  const n = Number(process.env.SOCIAL_ENQUEUE_WINDOW_HOURS ?? "72");
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 72;
}

export function isSocialDryRun(): boolean {
  return parseEnvBool(process.env.SOCIAL_DRY_RUN, false);
}

/** Attach listing cover image to Mastodon posts (same URL as on-site cards). Set to 0 to disable. */
export function mastodonAttachCover(): boolean {
  return parseEnvBool(process.env.MASTODON_ATTACH_COVER, true);
}

export function mastodonVisibility(): "public" | "unlisted" | "private" | "direct" {
  const v = (process.env.MASTODON_VISIBILITY ?? "public").trim().toLowerCase();
  if (v === "unlisted" || v === "private" || v === "direct") return v;
  return "public";
}

export function activeSocialPlatforms(): SocialPlatform[] {
  const platforms: SocialPlatform[] = [];
  const enqueueMastodon =
    isMastodonSocialEnabled() ||
    parseEnvBool(process.env.SOCIAL_MASTODON_ENQUEUE, false) ||
    parseEnvBool(process.env.SOCIAL_ENQUEUE_ENABLED, false);
  if (enqueueMastodon) platforms.push("mastodon");
  if (isPillowfortSocialEnabled()) platforms.push("pillowfort");
  if (
    isRedditSocialEnabled() ||
    parseEnvBool(process.env.SOCIAL_REDDIT_ENQUEUE, false) ||
    parseEnvBool(process.env.SOCIAL_ENQUEUE_ENABLED, false)
  ) {
    platforms.push("reddit");
  }
  if (
    isBlueskySocialEnabled() ||
    parseEnvBool(process.env.SOCIAL_BLUESKY_ENQUEUE, false) ||
    parseEnvBool(process.env.SOCIAL_ENQUEUE_ENABLED, false)
  ) {
    platforms.push("bluesky");
  }
  return platforms;
}

/** Outbox targets per platform (reddit may fan out to home + allowlist). */
export function socialOutboxTargets(platform: SocialPlatform): string[] {
  if (platform !== "reddit") return [""];
  return ["", ...redditCrosspostSubreddits()];
}
