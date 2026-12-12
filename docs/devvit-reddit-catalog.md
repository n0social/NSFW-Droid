# r/NSFWDroidHub — Devvit catalog bot

When Reddit blocks **prefs/apps** OAuth creation, use this **Devvit** app instead of the droplet `REDDIT_*` bot. It polls a public JSON feed on the site and submits **link posts** to your sub.

**Feed:** `GET https://www.nsfwdroid.com/api/feeds/reddit-catalog`  
**App source:** `devvit/nsfwdroid-catalog-bot/`

---

## What you need

- Reddit account with **mod** access to **r/NSFWDroidHub**
- [developers.reddit.com](https://developers.reddit.com) login (same or main account — Devvit signup is separate from prefs/apps)
- Node.js **22+** on your machine for `npm run build` / `devvit upload`
- Site deployed with the catalog feed route (merge PR that adds `/api/feeds/reddit-catalog`)

---

## One-time: publish the Devvit app

```bash
cd devvit/nsfwdroid-catalog-bot
npm install
npm run build
npx devvit login
npx devvit upload
```

Follow prompts. First upload registers the app name `nsfwdroid-catalog-bot` under your developer account.

**Playtest** on the hub (optional before install):

```bash
npm run playtest
```

Uses `devvit.json` → `dev.subreddit: NSFWDroidHub`. Refresh the playtest URL Devvit prints.

**Launch / review:** Subs over ~200 members may need Reddit app review after `npx devvit upload` — see [Reddit launch guide](https://developers.reddit.com/docs/launch). For a small new hub, install-from-dev-portal often works while review is pending; check current Devvit policy in the portal.

---

## Install on r/NSFWDroidHub

1. Devvit portal → your app → **Install** → choose **r/NSFWDroidHub**.
2. Open **App settings** for that installation and set:

| Setting | Recommended |
| --- | --- |
| **Catalog JSON feed URL** | `https://www.nsfwdroid.com/api/feeds/reddit-catalog?limit=50` |
| **Target subreddit** | `NSFWDroidHub` |
| **Poll interval (minutes)** | `120` (≈ aligns with ingest cadence; min 15) |
| **Max link posts per run** | `2` (raise to `5` only if comfortable) |
| **Title suffix** | `· NSFW Droid` |
| **Remember this many posted game IDs** | `500` |

3. Save settings. Install/upgrade schedules a cron job + one warm-up run ~20s later.

---

## Behavior

- Fetches the feed window (recent catalog titles by `firstSeenAt`).
- **First run** posts only the newest entries in that window, up to **max per run** (no full-catalog backfill).
- Later runs post only games **after** the last checkpoint / not in dedupe memory.
- Posts are **link** submissions to `https://www.nsfwdroid.com/game/{slug}`, marked **NSFW**.

Logs: Devvit app logs in the developer portal for your installation.

---

## Droplet Reddit OAuth bot

The optional `REDDIT_ENABLED` pipeline in [social-reddit.md](social-reddit.md) remains available if OAuth is approved later. **Do not enable both** at high volume — pick Devvit **or** droplet OAuth for Reddit to avoid duplicate posts.

---

## Changing feed host

HTTP fetch is limited to `www.nsfwdroid.com` and `nsfwdroid.com` in `devvit.json`. For another domain, update `permissions.http.domains`, rebuild, and re-upload.