import { AtpAgent, type AppBskyEmbedExternal } from "@atproto/api";
import { fetchSafeOutboundUrl } from "@/lib/outbound-fetch";
import { siteUrl } from "@/lib/site";
import { formatBlueskyPost, type SocialPostPayload } from "@/lib/social/compose";
import { resolveListingCoverUrl } from "@/lib/social/cover-url";
import { blueskyIdentifier, blueskyServiceUrl } from "@/lib/social/config";
import { appendSocialLog } from "@/lib/social/log";
import { shouldPostWithoutCoverOnError } from "@/lib/social/mastodon";

const COVER_FETCH_TIMEOUT_MS = 30_000;
const COVER_MAX_BYTES = 1_000_000;

export type BlueskySelfLabels = {
  $type: "com.atproto.label.defs#selfLabels";
  values: { val: string }[];
};

/** NSFW catalog posts — self-label per Bluesky adult content settings. */
export function buildBlueskySelfLabels(): BlueskySelfLabels {
  return {
    $type: "com.atproto.label.defs#selfLabels",
    values: [{ val: "sexual" }, { val: "porn" }],
  };
}

function coverFetchUserAgent(): string {
  const base = siteUrl.replace(/\/$/, "");
  return `NSFWDroid-Social/1.0 (+${base})`;
}

function appPassword(): string {
  const pw = process.env.BLUESKY_APP_PASSWORD?.trim();
  if (!pw) throw new Error("BLUESKY_APP_PASSWORD is not set");
  return pw;
}

async function loginAgent(agent: AtpAgent): Promise<void> {
  const identifier = blueskyIdentifier();
  if (!identifier) throw new Error("BLUESKY_HANDLE or BLUESKY_IDENTIFIER is not set");
  const res = (await agent.login({ identifier, password: appPassword() })) as {
    success: boolean;
    status?: number;
  };
  if (!res.success) {
    throw new Error(`bluesky_login_failed:${res.status ?? "unknown"}`);
  }
}

export function buildBlueskyExternalEmbed(
  payload: SocialPostPayload,
): AppBskyEmbedExternal.Main {
  const description = payload.affiliateUrl
    ? "Affiliate link on our catalog page. 18+"
    : "NSFW game listing on NSFW Droid. 18+";
  return {
    $type: "app.bsky.embed.external" as const,
    external: {
      uri: payload.url,
      title: payload.title.slice(0, 200),
      description: description.slice(0, 300),
    },
  };
}

export type BlueskyPostBundle = {
  text: string;
  labels: BlueskySelfLabels;
  embed?: AppBskyEmbedExternal.Main | { $type: "app.bsky.embed.images"; images: unknown[] };
};

export function buildBlueskyPostBundle(payload: SocialPostPayload): BlueskyPostBundle {
  return {
    text: formatBlueskyPost(payload),
    labels: buildBlueskySelfLabels(),
    embed: buildBlueskyExternalEmbed(payload),
  };
}

async function uploadCoverBlob(
  agent: AtpAgent,
  imageUrl: string,
): Promise<{ ref: unknown; mime: string } | null> {
  const resolved = resolveListingCoverUrl(imageUrl) ?? imageUrl;
  const imageRes = await fetchSafeOutboundUrl(resolved, {
    headers: { "User-Agent": coverFetchUserAgent(), Accept: "image/*,*/*;q=0.8" },
    signal: AbortSignal.timeout(COVER_FETCH_TIMEOUT_MS),
  });
  if (!imageRes.ok) {
    throw new Error(`cover_fetch_failed:${imageRes.status}`);
  }
  const buf = Buffer.from(await imageRes.arrayBuffer());
  if (buf.length > COVER_MAX_BYTES) {
    throw new Error(`cover_too_large:${buf.length}`);
  }
  const mime = (imageRes.headers.get("content-type") ?? "image/jpeg").split(";")[0]!.trim();
  const uploaded = (await agent.uploadBlob(buf, { encoding: mime })) as {
    success: boolean;
    status?: number;
    data: { blob: unknown };
  };
  if (!uploaded.success) {
    throw new Error(`bluesky_blob_${uploaded.status ?? "unknown"}`);
  }
  return { ref: uploaded.data.blob, mime };
}

export type BlueskyPostResult = {
  id: string;
  url: string | null;
};

export async function postBlueskyStatus(
  payload: SocialPostPayload,
  options?: { attachCover?: boolean; dryRun?: boolean },
): Promise<BlueskyPostResult> {
  const bundle = buildBlueskyPostBundle(payload);
  if (options?.dryRun) {
    return { id: "dry-run", url: null };
  }

  const agent = new AtpAgent({ service: blueskyServiceUrl() });
  await loginAgent(agent);

  let embed = bundle.embed as
    | AppBskyEmbedExternal.Main
    | {
        $type: "app.bsky.embed.images";
        images: {
          alt: string;
          image: unknown;
        }[];
      };
  const coverUrl = resolveListingCoverUrl(payload.coverImageUrl);
  if (options?.attachCover && coverUrl) {
    try {
      const blob = await uploadCoverBlob(agent, coverUrl);
      if (blob) {
        embed = {
          $type: "app.bsky.embed.images",
          images: [
            {
              alt: `${payload.title} cover (18+)`,
              image: blob.ref,
            },
          ],
        };
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const logEntry = {
        warn: "bluesky_cover_skipped",
        slug: payload.slug,
        message,
      };
      appendSocialLog(logEntry);
      console.warn(JSON.stringify(logEntry));
      if (!shouldPostWithoutCoverOnError(message)) {
        throw err instanceof Error ? err : new Error(message);
      }
    }
  }

  const postRes = await agent.post({
    $type: "app.bsky.feed.post",
    text: bundle.text,
    embed: embed as { $type: string },
    labels: bundle.labels as { $type: string; values: { val: string }[] },
    createdAt: new Date().toISOString(),
  });

  const uri = postRes.uri;
  const handle = agent.session?.handle ?? blueskyIdentifier().replace(/^@/, "");
  const rkey = uri.split("/").pop() ?? "";
  const url = handle ? `https://bsky.app/profile/${handle}/post/${rkey}` : null;
  return { id: uri, url };
}

/** Session check without publishing (used by bluesky-verify.ts). */
export async function blueskyGetSession(): Promise<{
  did: string;
  handle: string;
}> {
  const agent = new AtpAgent({ service: blueskyServiceUrl() });
  await loginAgent(agent);
  if (!agent.session?.did || !agent.session.handle) {
    throw new Error("bluesky_session_missing");
  }
  return { did: agent.session.did, handle: agent.session.handle };
}