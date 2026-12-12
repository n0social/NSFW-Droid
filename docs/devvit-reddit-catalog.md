# r/NSFWDroidHub — Devvit catalog bot

When Reddit blocks **prefs/apps** OAuth creation, use this **Devvit** app instead of the droplet `REDDIT_*` bot. It polls a public JSON feed on the site and submits **link posts** to your sub.

**Feed:** `GET https://www.nsfwdroid.com/api/feeds/reddit-catalog`  
**App source:** `devvit/nsfwdroid-catalog-bot/`

---

## What you need

- Reddit account with **mod** access to **r/NSFWDroidHub**
- [developers.reddit.com](https://developers.reddit.com) signup (phone browser is fine)
- Site deployed with `/api/feeds/reddit-catalog` (merge + droplet deploy)
- **One-time** Devvit CLI login (see below) — not necessarily on a laptop

---

## Laptop-free vs one-time login

| Step | Needs laptop? | Where it runs |
| --- | --- | --- |
| Catalog JSON feed | **No** | **Droplet** (normal site deploy) |
| Bot posting after install | **No** | **Reddit / Devvit** (scheduled on their servers) |
| **Install app + mod settings** | **No** | **Phone/desktop browser** — [developers.reddit.com](https://developers.reddit.com) → Install on **r/NSFWDroidHub** |
| **First `devvit login`** | **Once, any machine** | Browser OAuth; copy `~/.devvit/token` to a secret if you will not use that machine again |
| **`devvit upload`** (new versions) | **No** (after token saved) | **Cloud Agent VM**, **droplet**, or **GitHub Actions** via `scripts/devvit-upload-catalog-bot.sh` + `DEVVIT_TOKEN` |

There is **no** droplet cron for Reddit posts when using Devvit — the droplet only serves the feed URL.

### Upload without your laptop (after one login somewhere)

1. Once, on any machine with Node 22+: `cd devvit/nsfwdroid-catalog-bot && npx devvit login` (browser opens).
2. Copy the token file (do **not** commit or paste in chat):

   `cat ~/.devvit/token`

3. Store as a private secret, e.g. GitHub repo secret `DEVVIT_TOKEN`, or briefly on the droplet for a one-off upload.
4. Upload from CI/VM:

   ```bash
   DEVVIT_TOKEN='…' ./scripts/devvit-upload-catalog-bot.sh
   ```

`devvit publish` / first-time app review may still need clicks in the **developer portal** (phone is fine).

---

## One-time: first publish (any machine)

```bash
cd devvit/nsfwdroid-catalog-bot
npm install --legacy-peer-deps
npm run build
npx devvit login
npx devvit upload
```

Or use `DEVVIT_TOKEN` + `scripts/devvit-upload-catalog-bot.sh` after step `devvit login` above.

First upload registers the app name `nsfwdroid-hub-bot` under your developer account.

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
| **Target subreddit** | `NSFWDroidHub` (optional once the uploaded app falls back to the install sub; still recommended) |
| **Poll interval (minutes)** | `120` (≈ aligns with ingest cadence; min 15) |
| **Max link posts per run** | `2` (raise to `5` only if comfortable) |
| **Title suffix** | `· NSFW Droid` |
| **Site URL** | `https://www.nsfwdroid.com` (substituted into CTA) |
| **Site motto** | `#1 Site for NSFW Web & Mobile Gaming` |
| **Catalog CTA template** | `Browse more NSFW web & mobile games at {siteUrl}` |
| **Remember this many posted game IDs** | `500` |

The motto and CTA strings match `siteTagline` and `DEFAULT_CATALOG_CTA_TEMPLATE` in the main site repo (`src/lib/site.ts`, `src/lib/social/compose.ts`).

3. Save settings. Install/upgrade schedules a cron job, runs one **immediate** poll, and schedules another warm-up ~20s later.

If the feed poll logs show `Missing targetSubreddit setting. Skipping run.`, either set **Target subreddit** to `NSFWDroidHub` and save (no reinstall), or upload a build that falls back to the install subreddit when that field is empty.

### Troubleshooting (no posts)

1. **Devvit portal → app → r/NSFWDroidHub → Logs** around install/upgrade. Look for:
   - `[poll-catalog-feed] run started target=NSFWDroidHub`
   - `Feed entries=` (should be &gt; 0)
   - `Selected entries=` (first run should be 2 if max posts is 2)
   - `submitPost ok` or `submitPost failed` / `Catalog feed request failed`
   - `Scheduling with cron=0 */2 * * *` when poll interval is 120 minutes
2. **Mod queue / spam** — link posts are submitted as the **app account**. Check **Mod Queue** and **Removed**; approve if AutoMod held them.
3. **App permissions** — In sub **Community apps**, open the bot → ensure it can post (re-save mod permissions or reinstall if needed). Upload builds that request `permissions.reddit.scope: moderator` when Reddit prompts on upgrade.
4. **`Selected entries=0`** with a checkpoint — Redis may think everything is caught up; wait for new catalog ingest or ask an agent about clearing the install’s dedupe key (last resort).
5. **`submitComment failed (post kept)`** — Posts can still appear without the bot comment; fix is only needed for the comment body.

---

## Behavior

- Fetches the feed window (recent catalog titles by `firstSeenAt`).
- **First run** posts only the newest entries in that window, up to **max per run** (no full-catalog backfill).
- Later runs post only games **after** the last checkpoint / not in dedupe memory.
- Posts are **link** submissions to `https://www.nsfwdroid.com/game/{slug}`, marked **NSFW**.
- Reddit link posts have no body text, so the bot adds an **app-account comment** on each post with copy aligned to **Mastodon** (`src/lib/social/compose.ts` — title, game URL, affiliate note when present, hashtags), plus the **site motto** and a **CTA** to browse more games on nsfwdroid.com.
- When the feed includes `coverImageUrl`, the comment starts with a markdown image line (same cover Mastodon attaches when `MASTODON_ATTACH_COVER` is on).
- Feed fields: `coverImageUrl`, `affiliateUrl` (requires droplet deploy after merge — see below).

### After merging feed changes

Reddit polls the live site. Deploy the droplet so `/api/feeds/reddit-catalog` exposes `coverImageUrl` and `affiliateUrl`; then upload a new Devvit build if handlers/settings changed (`./scripts/devvit-upload-catalog-bot.sh` or `npx devvit upload` in `devvit/nsfwdroid-catalog-bot/`).

Logs: Devvit app logs in the developer portal for your installation.

---

## Droplet Reddit OAuth bot

The optional `REDDIT_ENABLED` pipeline in [social-reddit.md](social-reddit.md) remains available if OAuth is approved later. **Do not enable both** at high volume — pick Devvit **or** droplet OAuth for Reddit to avoid duplicate posts.

---

## Changing feed host

HTTP fetch is limited to `www.nsfwdroid.com` and `nsfwdroid.com` in `devvit.json`. For another domain, update `permissions.http.domains`, rebuild, and re-upload.