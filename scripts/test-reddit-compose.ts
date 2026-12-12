import { buildSocialPostPayload, formatRedditLinkPost } from "@/lib/social/compose";

const payload = buildSocialPostPayload({
  title: "Test Visual Novel",
  slug: "test-vn",
  coverImageUrl: null,
  affiliateUrl: null,
});

const { title, url } = formatRedditLinkPost(payload);
if (!title.includes("NSFW Droid") || title.length > 300) {
  throw new Error(`unexpected reddit title: ${title}`);
}
if (!url.includes("/game/test-vn")) {
  throw new Error(`unexpected reddit url: ${url}`);
}

console.log("test-reddit-compose: ok");