# Social posting — Bluesky (AT Protocol)

Automated catalog discovery posts for **new listings**, using the same **social outbox** as Mastodon and Reddit. Each post links to `https://www.nsfwdroid.com/game/{slug}` with NSFW self-labels.

**Related:** [social-mastodon-pillowfort.md](social-mastodon-pillowfort.md) (shared outbox architecture), [social-reddit.md](social-reddit.md).

## Account setup (Sky — phone friendly)

Do this once in the Bluesky app or at [bsky.app](https://bsky.app).

### 1. Create the account

1. Open **bsky.app** → **Create account**.
2. Pick a handle, for example:
   - `nsfwdroid.bsky.social` (default subdomain), or
   - `nsfwdroid.com` if you add the domain in Bluesky settings later.
3. Use a strong password; store it in your password manager (not on the droplet).

### 2. Adult content and automation settings

In **Settings**:

1. **Content filters** → allow **adult / sexual** content for your own consumption and posting context as needed.
2. **Moderation** → ensure you can publish adult-labeled posts (self-labels on each catalog post).
3. When Bluesky offers a **bot / automation** disclosure on the profile, enable it for this catalog account.

### 3. App password (required for the droplet)

Bluesky does **not** use your account password on the server.

1. **Settings → Privacy & security → App passwords**.
2. Create an app password (e.g. name `nsfwdroid-droplet`).
3. Copy it once — you will set `BLUESKY_APP_PASSWORD` on the droplet only.

### 4. Profile (reuse Mastodon art — not Reddit)

Use the **same PNG files** as production Mastodon (`@nsfwdroid@mastodon.social`). Full spec: [social-mastodon-pillowfort.md § Profile](social-mastodon-pillowfort.md#profile-avatar-banner-bio).

| Field | Value |
| --- | --- |
| Display name | **NSFW Droid** |
| Bio | Same default as Mastodon (`DEFAULT_NOTE` in `scripts/mastodon-update-profile.ts`) — 18+ catalog, new drops, weekly newsletter, Vesper. Include `https://www.nsfwdroid.com` in the bio text (Bluesky has no separate “website” field like Mastodon). |
| **Avatar** | **Vesper** close-up, square **~400×400** PNG — e.g. `mastodon-avatar-vesper.png` |
| **Banner** | Marketing header **1500×500** — **`public/social/mastodon-banner-vesper-bunny-motto.png`** (same file as Mastodon). Displays brand wordmark, **`siteTagline`** (“#1 Site for NSFW Web & Mobile Gaming”), and Vesper in pink bunny outfit (18+ catalog promo, not explicit). Regenerate: `npx tsx scripts/generate-social-profile-banner.ts`. |

**Do not** use Reddit-specific branding for Bluesky profile art: no r/NSFWDroidHub hub graphics, Devvit app icons, or assets under `devvit/nsfwdroid-catalog-bot/`. Those channels are separate; Bluesky should look like **Mastodon**, not Reddit.

**Banner in git:** `public/social/mastodon-banner-vesper-bunny-motto.png`. **Avatar** off git (same Vesper close-up PNG as Mastodon).

**Apply (pick one):**

1. **Bluesky app / bsky.app → Settings → profile** — upload avatar PNG + banner PNG from the repo path above (fastest for Sky on phone).
2. **Script** (when droplet env has `BLUESKY_HANDLE` + `BLUESKY_APP_PASSWORD`; script ships with the Bluesky social PR):

```bash
set -a && source /etc/nsfwdroid.env && set +a
npx tsx scripts/bluesky-update-profile.ts \
  --avatar=/path/mastodon-avatar-vesper.png \
  --header=public/social/mastodon-banner-vesper-bunny-motto.png
```

Same `--avatar` / `--header` paths as `scripts/mastodon-update-profile.ts`. Optional `--dry-run` prints intended fields without logging in.

Confirm session: `npx tsx scripts/bluesky-verify.ts`.

### 5. What we post (self-labels)

Each automated post includes author **self-labels** `sexual` and `porn` (see `buildBlueskySelfLabels()` in code). Covers, when attached, use alt text noting 18+. Text includes affiliate disclosure when the listing has an affiliate URL.

## Droplet configuration

Add to `/etc/nsfwdroid.env` (never commit):

```bash
SOCIAL_BLUESKY_ENABLED=1
BLUESKY_HANDLE=nsfwdroid.bsky.social
BLUESKY_APP_PASSWORD=xxxx-xxxx-xxxx-xxxx
# Optional:
# BLUESKY_SERVICE_URL=https://bsky.social
# BLUESKY_ATTACH_COVER=1
# SOCIAL_BLUESKY_ENQUEUE=1   # enqueue without drain credentials (rare)
```

Shared caps (same as Mastodon):

```bash
SOCIAL_MAX_PER_INGEST=3
SOCIAL_MAX_PER_DAY=15
SOCIAL_DRAIN_LIMIT=10
SOCIAL_ENQUEUE_WINDOW_HOURS=72
```

Turn on the shared social pipeline:

```bash
SOCIAL_ENQUEUE_ENABLED=1   # or SOCIAL_BLUESKY_ENABLED=1 alone
SOCIAL_DRY_RUN=0
```

After deploy, ingest runs enqueue + drain when enabled (see [autonomous-ops.md](autonomous-ops.md)).

## Verify

From the app directory on a machine with env loaded:

```bash
set -a && source /etc/nsfwdroid.env && set +a
npx tsx scripts/bluesky-verify.ts              # session check
npx tsx scripts/bluesky-verify.ts --dry-run    # compose + labels only
npx tsx scripts/test-bluesky-compose.ts
```

Optional live test post (small text-only):

```bash
npx tsx scripts/bluesky-verify.ts --post-sample
```

## Post shape

- **Text:** `formatBlueskyPost()` — title, game URL, affiliate note, hashtags (Mastodon parity), **300 grapheme** max.
- **Embed:** external link card to the game page; if `BLUESKY_ATTACH_COVER=1` and cover fetch succeeds, **image embed** instead (like Mastodon media-first).
- **Labels:** `sexual`, `porn` on every post.

## Architecture

```
ingest-all → enqueue → social_outbox (platform=bluesky) → drain → nsfwdroid-social.log
```

Migration: `drizzle/0017_social_bluesky.sql` adds `bluesky` to `social_platform` enum.

## Security

- Only **app passwords** on the droplet — never the account password.
- Rotate the app password if leaked; revoke in Bluesky settings.