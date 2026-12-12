import {
  buildSocialPostPayload,
  formatCatalogSocialBody,
  formatRedditLinkPost,
} from "@/lib/social/compose";
import { siteTagline } from "@/lib/site";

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

const body = formatCatalogSocialBody(
  buildSocialPostPayload({
    title: "Test Visual Novel",
    slug: "test-vn",
    coverImageUrl: null,
    affiliateUrl: null,
  }),
);
if (!body.includes(siteTagline) || !body.includes("https://www.nsfwdroid.com")) {
  throw new Error(`unexpected catalog body: ${body}`);
}

console.log("test-reddit-compose: ok");