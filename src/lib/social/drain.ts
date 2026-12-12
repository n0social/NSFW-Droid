import { asc, eq } from "drizzle-orm";
import type { CatalogDb } from "@/db";
import { socialOutbox } from "@/db/schema";
import type { SocialPostPayload } from "@/lib/social/compose";
import {
  countRedditCrosspostsPostedToday,
  countSocialPostedToday,
} from "@/lib/social/enqueue";
import {
  blueskyAttachCover,
  isBlueskySocialEnabled,
  isMastodonSocialEnabled,
  isPillowfortSocialEnabled,
  isRedditSocialEnabled,
  isSocialDryRun,
  mastodonAttachCover,
  redditMaxCrosspostsPerDay,
  socialMaxPerDay,
  socialRedditMaxPerDay,
  type SocialPlatform,
} from "@/lib/social/config";
import { postBlueskyStatus } from "@/lib/social/bluesky";
import { postMastodonStatus } from "@/lib/social/mastodon";
import { resolveRedditSubreddit, submitRedditLinkPost } from "@/lib/social/reddit";

export type SocialDrainResult = {
  processed: number;
  posted: number;
  failed: number;
  skipped: number;
  byPlatform: Record<SocialPlatform, { posted: number; failed: number; skipped: number }>;
};

function payloadFromRow(raw: unknown): SocialPostPayload {
  const p = raw as SocialPostPayload;
  if (!p?.title || !p?.url || !p?.slug) {
    throw new Error("invalid_social_payload");
  }
  return p;
}

export async function drainSocialOutbox(
  db: CatalogDb,
  options?: { limit?: number },
): Promise<SocialDrainResult> {
  const limit = options?.limit ?? 10;
  const dryRun = isSocialDryRun();

  const result: SocialDrainResult = {
    processed: 0,
    posted: 0,
    failed: 0,
    skipped: 0,
    byPlatform: {
      mastodon: { posted: 0, failed: 0, skipped: 0 },
      pillowfort: { posted: 0, failed: 0, skipped: 0 },
      reddit: { posted: 0, failed: 0, skipped: 0 },
      bluesky: { posted: 0, failed: 0, skipped: 0 },
    },
  };

  const pending = await db
    .select()
    .from(socialOutbox)
    .where(eq(socialOutbox.status, "pending"))
    .orderBy(asc(socialOutbox.createdAt))
    .limit(limit);

  for (const row of pending) {
    result.processed += 1;
    const platform = row.platform as SocialPlatform;

    const dayCap =
      platform === "reddit" ? socialRedditMaxPerDay() : socialMaxPerDay();
    const postedToday = await countSocialPostedToday(db, platform);
    if (postedToday >= dayCap) {
      result.skipped += 1;
      result.byPlatform[platform].skipped += 1;
      continue;
    }

    if (platform === "reddit") {
      const postTarget = row.postTarget ?? "";
      if (postTarget) {
        const crossToday = await countRedditCrosspostsPostedToday(db);
        if (crossToday >= redditMaxCrosspostsPerDay()) {
          result.skipped += 1;
          result.byPlatform.reddit.skipped += 1;
          continue;
        }
      }
      if (!isRedditSocialEnabled() && !dryRun) {
        result.skipped += 1;
        result.byPlatform.reddit.skipped += 1;
        continue;
      }
    }

    if (platform === "pillowfort") {
      if (!isPillowfortSocialEnabled()) {
        await db
          .update(socialOutbox)
          .set({
            status: "skipped",
            error: "pillowfort_manual_or_api_not_configured",
            updatedAt: new Date(),
          })
          .where(eq(socialOutbox.id, row.id));
        result.skipped += 1;
        result.byPlatform.pillowfort.skipped += 1;
        continue;
      }
      await db
        .update(socialOutbox)
        .set({
          status: "skipped",
          error: "pillowfort_adapter_not_implemented",
          updatedAt: new Date(),
        })
        .where(eq(socialOutbox.id, row.id));
      result.skipped += 1;
      result.byPlatform.pillowfort.skipped += 1;
      continue;
    }

    if (platform === "mastodon" && !isMastodonSocialEnabled() && !dryRun) {
      result.skipped += 1;
      result.byPlatform.mastodon.skipped += 1;
      continue;
    }

    if (platform === "bluesky" && !isBlueskySocialEnabled() && !dryRun) {
      result.skipped += 1;
      result.byPlatform.bluesky.skipped += 1;
      continue;
    }

    try {
      const payload = payloadFromRow(row.payload);
      let externalId: string;
      if (platform === "mastodon") {
        const post = await postMastodonStatus(payload, {
          attachCover: mastodonAttachCover(),
          dryRun,
        });
        externalId = post.id;
      } else if (platform === "reddit") {
        const subreddit = resolveRedditSubreddit(row.postTarget ?? "");
        const post = await submitRedditLinkPost(payload, {
          subreddit,
          dryRun,
        });
        externalId = post.id;
      } else if (platform === "bluesky") {
        const post = await postBlueskyStatus(payload, {
          attachCover: blueskyAttachCover(),
          dryRun,
        });
        externalId = post.id;
      } else {
        throw new Error(`unsupported_platform:${platform}`);
      }

      await db
        .update(socialOutbox)
        .set({
          status: "posted",
          externalId,
          error: null,
          postedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(socialOutbox.id, row.id));

      result.posted += 1;
      result.byPlatform[platform].posted += 1;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await db
        .update(socialOutbox)
        .set({
          status: "failed",
          error: message.slice(0, 2000),
          updatedAt: new Date(),
        })
        .where(eq(socialOutbox.id, row.id));
      result.failed += 1;
      result.byPlatform[platform].failed += 1;
    }
  }

  return result;
}
