import "dotenv/config";
import {
  blueskyGetSession,
  buildBlueskyPostBundle,
  postBlueskyStatus,
} from "../src/lib/social/bluesky";
import { buildSocialPostPayload, graphemeLength } from "../src/lib/social/compose";
import { isBlueskySocialEnabled, isSocialDryRun } from "../src/lib/social/config";

async function main() {
  const dryRun =
    process.argv.includes("--dry-run") ||
    isSocialDryRun() ||
    !isBlueskySocialEnabled();

  if (dryRun) {
    const payload = buildSocialPostPayload({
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
        textGraphemes: graphemeLength(bundle.text),
        labels: bundle.labels,
        embedType: bundle.embed?.$type,
        sampleText: bundle.text.slice(0, 120),
      }),
    );
    return;
  }

  const session = await blueskyGetSession();
  console.log(JSON.stringify({ ok: true, mode: "session", ...session }));

  if (process.argv.includes("--post-sample")) {
    const payload = buildSocialPostPayload({
      title: process.env.BLUESKY_VERIFY_TITLE?.trim() || "NSFW Droid Bluesky verify",
      slug: "bluesky-verify",
      coverImageUrl: null,
      affiliateUrl: null,
    });
    const post = await postBlueskyStatus(payload, {
      attachCover: false,
      dryRun: false,
    });
    console.log(JSON.stringify({ ok: true, mode: "posted_sample", ...post }));
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});