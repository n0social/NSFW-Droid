/**
 * Regenerate Mastodon / Bluesky profile header PNG (1500×500) from committed source art.
 *
 * Usage:
 *   npx tsx scripts/generate-social-profile-banner.ts
 *
 * Inputs:
 *   assets/social/mastodon-banner-vesper-bunny-motto-source.jpg
 * Output:
 *   public/social/mastodon-banner-vesper-bunny-motto.png
 *
 * Typography spec (editable): assets/social/mastodon-banner-vesper-bunny-motto.svg
 * Motto: siteTagline in src/lib/site.ts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { siteTagline } from "@/lib/site";

const ROOT = process.cwd();
const SOURCE = join(ROOT, "assets/social/mastodon-banner-vesper-bunny-motto-source.jpg");
const OUT = join(ROOT, "public/social/mastodon-banner-vesper-bunny-motto.png");
const WIDTH = 1500;
const HEIGHT = 500;

async function main() {
  readFileSync(SOURCE);
  if (!siteTagline.includes("NSFW")) {
    throw new Error(`Unexpected siteTagline: ${siteTagline}`);
  }
  const meta = await sharp(SOURCE)
    .resize(WIDTH, HEIGHT, { fit: "cover", position: "centre" })
    .png({ compressionLevel: 9 })
    .toFile(OUT);
  console.log(
    JSON.stringify({
      ok: true,
      out: OUT,
      siteTagline,
      width: meta.width,
      height: meta.height,
    }),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});