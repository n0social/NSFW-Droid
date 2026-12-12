/**
 * Smoke test: default OG/Twitter wiring (no Next layout import — avoids CSS load).
 * Run: npx tsx scripts/test-default-og-metadata.ts
 */
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  defaultOgImagePath,
  siteDefaultTitle,
  siteMetaDescription,
  siteName,
  siteKeywords,
  siteTagline,
  siteTaglineKeyword,
  siteUrl,
} from "../src/lib/site";

assert.equal(defaultOgImagePath, "/og-default.png");
assert.ok(existsSync("public/og-default.png"), "public/og-default.png must exist");

const layout = readFileSync("src/app/layout.tsx", "utf8");
assert.match(layout, /siteDefaultTitle/);
assert.match(layout, /siteMetaDescription/);
assert.equal(siteDefaultTitle.includes(siteTagline), true);
assert.ok(siteMetaDescription.includes(siteTagline));
assert.ok(siteKeywords.includes(siteTaglineKeyword));
assert.match(layout, /siteKeywords/);
assert.match(layout, /card: "summary_large_image"/);
assert.match(layout, /images: \[defaultOgImagePath\]/);

const absolute = new URL(defaultOgImagePath, siteUrl).href;
assert.equal(absolute, `${siteUrl.replace(/\/$/, "")}/og-default.png`);

console.log(JSON.stringify({ ok: true, siteName, absoluteOgUrl: absolute }, null, 2));
