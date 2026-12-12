#!/usr/bin/env npx tsx
/**
 * One-time script app OAuth: exchange Reddit username/password for refresh_token.
 * Store REDDIT_REFRESH_TOKEN on the droplet only (never commit).
 *
 * Requires REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, REDDIT_USERNAME, REDDIT_PASSWORD.
 */
const TOKEN_URL = "https://www.reddit.com/api/v1/access_token";

function required(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) {
    console.error(`Missing ${name}`);
    process.exit(1);
  }
  return v;
}

function userAgent(): string {
  return (
    process.env.REDDIT_USER_AGENT?.trim() ??
    `web:NSFWDroid/1.0 (oauth setup; /u/${required("REDDIT_USERNAME")})`
  );
}

async function main(): Promise<void> {
  const clientId = required("REDDIT_CLIENT_ID");
  const clientSecret = required("REDDIT_CLIENT_SECRET");
  const username = required("REDDIT_USERNAME");
  const password = required("REDDIT_PASSWORD");

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const body = new URLSearchParams({
    grant_type: "password",
    username,
    password,
    scope: "identity submit read",
  });

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": userAgent(),
    },
    body,
  });

  const json = (await res.json()) as {
    refresh_token?: string;
    access_token?: string;
    error?: string;
  };

  if (!res.ok) {
    console.error("Token request failed:", res.status, json);
    process.exit(1);
  }

  if (!json.refresh_token) {
    console.error("No refresh_token in response — use a script-type Reddit app.");
    console.error(json);
    process.exit(1);
  }

  console.log("Save on droplet (/etc/nsfwdroid.env):");
  console.log(`REDDIT_REFRESH_TOKEN=${json.refresh_token}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});