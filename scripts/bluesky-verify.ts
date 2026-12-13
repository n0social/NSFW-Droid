import "dotenv/config";
import {
  blueskyGetSession,
  buildBlueskyPostBundle,
  postBlueskyStatus,
} from "../src/lib/social/bluesky";
import { blueskyAttachCover, isBlueskySocialEnabled, isSocialDryRun } from "../src/lib/social/config";
import { buildSocialPostPayload, graphemeLength } from "../src/lib/social/compose";
import { siteUrl } from "../src/lib/site";

type CatalogFeedItem = {
  slug: string;
  title: string;
  coverImageUrl?: string | null;
  affiliateUrl?: string | null;
};

async function loadPostSamplePayload() {
  const slug = process.env.BLUESKY_VERIFY_SLUG?.trim();
  const title = process.env.BLUESKY_VERIFY_TITLE?.trim();
  const cover = process.env.BLUESKY_VERIFY_COVER_URL?.trim();
  if (slug && title) {
    return buildSocialPostPayload({
      title,
      slug,
      coverImageUrl: cover ?? null,
      affiliateUrl: process.env.BLUESKY_VERIFY_AFFILIATE_URL?.trim() ?? null,
    });
  }

  const base = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || siteUrl).replace(/\/$/, "");
  const res = await fetch(`${base}/api/feeds/reddit-catalog?limit=1`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    throw new Error(`catalog_feed_${res.status}`);
  }
  const data = (await res.json()) as { items?: CatalogFeedItem[] };
  const item = data.items?.[0];
  if (!item?.slug || !item.title) {
    throw new Error("catalog_feed_empty");
  }
  return buildSocialPostPayload({
    title: item.title,
    slug: item.slug,
    coverImageUrl: item.coverImageUrl ?? null,
    affiliateUrl: item.affiliateUrl ?? null,
  });
}

async function main() {
  const dryRun =
    process.argv.includes("--dry-run") ||
    isSocialDryRun() ||
    !isBlueskySocialEnabled();

  const samplePayload = process.argv.includes("--post-sample")
    ? await loadPostSamplePayload()
    : null;

  if (dryRun) {
    const payload =
      samplePayload ??
      buildSocialPostPayload({
        title: process.env.BLUESKY_VERIFY_TITLE?.trim() || "NSFW Droid compose check",
        slug: "compose-check",
        coverImageUrl: null,
        affiliateUrl: null,
      });
    const bundle = buildBlueskyPostBundle(payload);
    console.log(
      JSON.stringify({
        ok: true,
        mode: "dry_run",
        reason: isBlueskySocialEnabled()
          ? "SOCIAL_DRY_RUN_or_--dry-run"
          : "bluesky_not_configured",
        slug: payload.slug,
        textGraphemes: graphemeLength(bundle.text),
        labels: bundle.labels,
        embedType: bundle.embed?.$type,
        attachCover: blueskyAttachCover() && Boolean(payload.coverImageUrl),
        sampleText: bundle.text,
      }),
    );
    return;
  }

  const session = await blueskyGetSession();
  console.log(JSON.stringify({ ok: true, mode: "session", ...session }));

  if (samplePayload) {
    const post = await postBlueskyStatus(samplePayload, {
      attachCover: blueskyAttachCover(),
      dryRun: false,
    });
    console.log(
      JSON.stringify({
        ok: true,
        mode: "posted_sample",
        slug: samplePayload.slug,
        gameUrl: samplePayload.url,
        ...post,
      }),
    );
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});