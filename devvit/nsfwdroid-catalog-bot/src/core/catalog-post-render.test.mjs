import { describe, expect, it } from "vitest";
import {
  DEFAULT_SITE_MOTTO,
  formatCatalogSocialBody,
  renderCatalogPost,
} from "./catalog-post-render.mjs";

describe("renderCatalogPost", () => {
  it("mirrors Mastodon copy with motto, CTA, and cover markdown", () => {
    const rendered = renderCatalogPost(
      {
        title: "Demo Visual Novel",
        url: "https://www.nsfwdroid.com/game/demo-vn",
        affiliateUrl: "https://example.com/aff",
        coverImageUrl: "https://img.itch.zone/a1234.jpg",
      },
      { titleSuffix: "· NSFW Droid" },
    );

    expect(rendered.title).toContain("Demo Visual Novel");
    expect(rendered.title).toContain("NSFW Droid");
    expect(rendered.url).toBe("https://www.nsfwdroid.com/game/demo-vn");
    expect(rendered.commentText).toMatch(/^!\[Demo Visual Novel\]\(https:\/\/img\.itch\.zone/);
    expect(rendered.commentText).toContain("Demo Visual Novel");
    expect(rendered.commentText).toContain("Affiliate link on our catalog page.");
    expect(rendered.commentText).toContain("#nsfwgames");
    expect(rendered.commentText).toContain("#nsfw");
    expect(rendered.commentText).toContain("#visualnovel");
    expect(rendered.commentText).toContain(DEFAULT_SITE_MOTTO);
    expect(rendered.commentText).toContain("Browse more NSFW web & mobile games at https://www.nsfwdroid.com");
  });

  it("honors custom motto and CTA template", () => {
    const body = formatCatalogSocialBody(
      {
        title: "Short RPG",
        url: "https://www.nsfwdroid.com/game/rpg",
        affiliateUrl: null,
        coverImageUrl: null,
      },
      {
        siteMotto: "Custom motto",
        catalogCtaTemplate: "See all games: {siteUrl}",
        siteUrl: "https://www.nsfwdroid.com",
      },
    );
    expect(body).toContain("Custom motto");
    expect(body).toContain("See all games: https://www.nsfwdroid.com");
    expect(body).toContain("#nsfwrpg");
  });
});