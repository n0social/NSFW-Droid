import assert from "node:assert/strict";
import {
  buildSocialPostPayload,
  formatBlueskyPost,
  graphemeLength,
  truncateToGraphemes,
} from "../src/lib/social/compose";
import {
  buildBlueskyPostBundle,
  buildBlueskySelfLabels,
} from "../src/lib/social/bluesky";

process.env.NEXT_PUBLIC_SITE_URL = "https://www.nsfwdroid.com";

const payload = buildSocialPostPayload({
  title: "Demo Visual Novel",
  slug: "demo-vn",
  coverImageUrl: null,
  affiliateUrl: "https://example.com/aff",
});

const post = formatBlueskyPost(payload);
assert.ok(post.includes("Demo Visual Novel"));
assert.ok(post.includes("https://www.nsfwdroid.com/game/demo-vn"));
assert.ok(post.includes("#nsfwgames"));
assert.ok(post.includes("#nsfw"));
assert.ok(post.includes("Browse more NSFW web & mobile games at https://www.nsfwdroid.com"));
assert.ok(graphemeLength(post) <= 300);

const longTitle = "A".repeat(200) + " Visual Novel ".repeat(20);
const longPayload = buildSocialPostPayload({
  title: longTitle,
  slug: "long",
  coverImageUrl: null,
  affiliateUrl: "https://example.com/aff",
});
const longPost = formatBlueskyPost(longPayload);
assert.ok(longPost.includes("#nsfwgames"));
assert.ok(longPost.includes("#nsfw"));
assert.ok(graphemeLength(longPost) <= 300);

assert.equal(truncateToGraphemes("café", 4), "café");
assert.equal(graphemeLength("é"), 1);

const labels = buildBlueskySelfLabels();
assert.equal(labels.$type, "com.atproto.label.defs#selfLabels");
assert.deepEqual(labels.values.map((v) => v.val).sort(), ["porn", "sexual"]);

const bundle = buildBlueskyPostBundle(payload);
assert.equal(bundle.embed?.$type, "app.bsky.embed.external");
const ext = bundle.embed && "external" in bundle.embed ? bundle.embed.external : null;
assert.ok(ext?.uri.includes("/game/demo-vn"));

console.log(JSON.stringify({ ok: true, graphemes: graphemeLength(post), labels }));