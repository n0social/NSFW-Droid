/**
 * Update the Bluesky profile for the app password in env.
 *
 * Reuses the same avatar/header PNGs as scripts/mastodon-update-profile.ts
 * (Vesper close-up ~400×400; marketing banner ~1500×500). Do not use Reddit
 * hub or Devvit branding assets.
 *
 * Never print or commit BLUESKY_APP_PASSWORD.
 *
 * Usage:
 *   set -a && source /etc/nsfwdroid.env && set +a
 *   npx tsx scripts/bluesky-update-profile.ts \
 *     --avatar=/path/mastodon-avatar-vesper.png \
 *     --header=/path/mastodon-banner-vesper-bunny.png
 */
import "dotenv/config";
import { AtpAgent } from "@atproto/api";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { graphemeLength } from "@/lib/social/compose";
import { blueskyIdentifier, blueskyServiceUrl } from "@/lib/social/config";
import {
  DEFAULT_DISPLAY_NAME,
  DEFAULT_NOTE,
  DEFAULT_WEBSITE,
} from "./mastodon-update-profile";

const BLUESKY_DESCRIPTION_MAX_GRAPHEMES = 256;

function argValue(name: string): string | undefined {
  const prefixed = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (prefixed) return prefixed.slice(name.length + 3);
  const idx = process.argv.indexOf(`--${name}`);
  if (idx >= 0) return process.argv[idx + 1];
  return undefined;
}

function flag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

function appPassword(): string {
  const pw = process.env.BLUESKY_APP_PASSWORD?.trim();
  if (!pw) throw new Error("Set BLUESKY_APP_PASSWORD");
  return pw;
}

function readImage(path: string): Buffer {
  return readFileSync(path);
}

async function uploadPng(agent: AtpAgent, path: string): Promise<unknown> {
  const buf = readImage(path);
  const uploaded = (await agent.uploadBlob(buf, { encoding: "image/png" })) as {
    success: boolean;
    status?: number;
    data: { blob: unknown };
  };
  if (!uploaded.success) {
    throw new Error(`bluesky_blob_${uploaded.status ?? "unknown"}:${basename(path)}`);
  }
  return uploaded.data.blob;
}

async function main() {
  const avatarPath = argValue("avatar");
  const headerPath = argValue("header");
  if (!avatarPath || !headerPath) {
    throw new Error(
      "Usage: npx tsx scripts/bluesky-update-profile.ts --avatar=AVATAR.png --header=HEADER.png",
    );
  }

  const displayName = argValue("display-name") ?? DEFAULT_DISPLAY_NAME;
  const description = argValue("note") ?? DEFAULT_NOTE;
  const website = argValue("website") ?? DEFAULT_WEBSITE;
  if (website && !description.includes(website)) {
    console.warn(
      JSON.stringify({
        warn: "description_missing_website",
        website,
        hint: "Mastodon DEFAULT_NOTE already includes the site URL; pass --note= if customizing.",
      }),
    );
  }
  if (graphemeLength(description) > BLUESKY_DESCRIPTION_MAX_GRAPHEMES) {
    throw new Error(
      `description is ${graphemeLength(description)} graphemes (Bluesky limit ${BLUESKY_DESCRIPTION_MAX_GRAPHEMES})`,
    );
  }

  if (flag("dry-run")) {
    console.log(
      JSON.stringify({
        ok: true,
        dry_run: true,
        display_name: displayName,
        description,
        description_graphemes: graphemeLength(description),
        website,
        avatar: avatarPath,
        banner: headerPath,
      }),
    );
    return;
  }

  const identifier = blueskyIdentifier();
  if (!identifier) throw new Error("Set BLUESKY_HANDLE or BLUESKY_IDENTIFIER");

  const agent = new AtpAgent({ service: blueskyServiceUrl() });
  const login = (await agent.login({ identifier, password: appPassword() })) as {
    success: boolean;
    status?: number;
  };
  if (!login.success) {
    throw new Error(`bluesky_login_failed:${login.status ?? "unknown"}`);
  }

  const avatarBlob = await uploadPng(agent, avatarPath);
  const bannerBlob = await uploadPng(agent, headerPath);

  await agent.upsertProfile((existing) => ({
    ...(existing ?? {}),
    displayName,
    description,
    avatar: avatarBlob as NonNullable<typeof existing>["avatar"],
    banner: bannerBlob as NonNullable<typeof existing>["banner"],
  }));

  const handle = agent.session?.handle ?? identifier.replace(/^@/, "");
  const profile = await agent.getProfile({ actor: agent.assertDid });
  console.log(
    JSON.stringify({
      ok: true,
      handle,
      did: agent.session?.did,
      display_name: profile.data.displayName,
      description: profile.data.description,
      avatar: profile.data.avatar,
      banner: profile.data.banner,
    }),
  );
}

if (process.argv[1] && /bluesky-update-profile/.test(process.argv[1])) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}