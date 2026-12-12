# NSFW Droid catalog bot (Devvit)

**App name on Reddit:** `nsfwdroid-hub-bot`

This Devvit app keeps **r/NSFWDroidHub** fed with new games from [NSFW Droid](https://www.nsfwdroid.com). It reads a public catalog feed from the site, then creates **NSFW link posts** in your subreddit on a schedule. It runs on Reddit’s servers after you install it—no VPS cron job required.

**Who it’s for:** Moderators of **r/NSFWDroidHub** (or any sub where you install the app and set the target sub). Maintained as part of the NSFW Droid project. After setup, posting is automatic.

---

## What it does

1. On a timer, fetches JSON from your configured **Catalog JSON feed URL** (default: `https://www.nsfwdroid.com/api/feeds/reddit-catalog?limit=50`).
2. Picks new catalog games it has not posted yet (with a rolling memory of recent IDs).
3. Submits **link posts** to the target subreddit, pointing at `https://www.nsfwdroid.com/game/{slug}`, marked **NSFW**.
4. Adds a **comment from the app account** on each post with a short game blurb, optional cover image line, site motto, and a “browse more games” call-to-action.

Comment text matches NSFW Droid’s on-site social style. **No Mastodon**—no Mastodon accounts or APIs involved.

Operator reference (more detail): [docs/devvit-reddit-catalog.md](../../docs/devvit-reddit-catalog.md)

---

## Install

1. Sign in at [developers.reddit.com](https://developers.reddit.com) with a Reddit account that **moderates** the target sub.
2. Open the **nsfwdroid-hub-bot** app (after the first upload from a developer account) → **Install** → choose **r/NSFWDroidHub** (or your hub sub).
3. Open **App settings** for that installation and save the table below (defaults are usually fine).

On install or upgrade, the app schedules polling, runs one poll immediately, and runs another warm-up poll about 20 seconds later.

### Recommended settings

| Setting | Suggested value |
| --- | --- |
| Catalog JSON feed URL | `https://www.nsfwdroid.com/api/feeds/reddit-catalog?limit=50` |
| Target subreddit | `NSFWDroidHub` (optional if installed on that sub; still recommended) |
| Poll interval (minutes) | `120` (minimum 15; aligns roughly with site ingest) |
| Max link posts per run | `2` |
| Title suffix | `· NSFW Droid` |
| Site URL | `https://www.nsfwdroid.com` |
| Site motto | `#1 Site for NSFW Web & Mobile Gaming` |
| Catalog CTA template | `Browse more NSFW web & mobile games at {siteUrl}` |
| Remember this many posted game IDs | `500` |

If logs show `Missing targetSubreddit setting. Skipping run.`, set **Target subreddit** and save—reinstall is not required.

### Upgrades

Upload a new build (see below), then in the Devvit portal use **Upgrade** on the sub’s installation. Mod settings are kept; polling is rescheduled.

### Logs

Devvit portal → your app → installation on the sub → **Logs**. Look for `[poll-catalog-feed]` lines: run started, `Feed entries=`, `Selected entries=`, `submitPost ok`, or errors.

### Mod queue

Posts are submitted as the **app account**, not your personal user. **AutoMod or spam filters may hold link posts.** Check **Mod Queue** and **Removed** and approve legitimate catalog posts.

---

## Behavior details

- **First poll** only posts up to **max per run** from the newest items in the feed window—no full backfill of the entire catalog.
- **Later polls** only post games newer than the last checkpoint / not in dedupe memory.
- **Schedule:** Cron is derived from **Poll interval** (e.g. 120 minutes → about every 2 hours).
- **Not tied to droplet Reddit OAuth:** Use this Devvit app **or** the optional server-side Reddit bot in site docs—not both at high volume, or you may get duplicate posts.

---

## Privacy and data

- The app **only** HTTP-fetches the **public** catalog JSON URL you configure (allowed domains: `www.nsfwdroid.com`, `nsfwdroid.com`).
- It **does not** access modmail, subscriber lists, or private sub data beyond what Devvit needs to post as the installed app.
- It writes small state (checkpoints / posted game IDs) to Devvit Redis for deduplication.
- It **posts only** to the subreddit you configure (default: the sub where the app is installed).

---

## Build, upload, and publish (developers)

From this directory (`devvit/nsfwdroid-catalog-bot/`):

```bash
npm install --legacy-peer-deps
npm run build
npx devvit login    # once per machine; opens browser
```

- **`npx devvit upload`** — Sends a new build to your Devvit developer account. Use this for every code change before install/upgrade. Does not by itself submit the app to public review.
- **`npx devvit publish`** — Submits the app for Reddit’s **launch / review** flow when required (e.g. larger subs or first public listing). Follow prompts in the portal; you may still need to upload the latest build first.

Optional local test against the hub sub:

```bash
npm run playtest
```

Headless upload: `scripts/devvit-upload-catalog-bot.sh` with `DEVVIT_TOKEN` (see repo docs).

---

## Quick checklist

1. Site live with `/api/feeds/reddit-catalog`.
2. `devvit upload` (and `devvit publish` when the portal requires review).
3. Install on r/NSFWDroidHub → set feed URL, poll interval, target sub.
4. Watch logs once; clear mod queue if needed.