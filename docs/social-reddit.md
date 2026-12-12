# Reddit posting

**Primary (no OAuth app):** [devvit-reddit-catalog.md](devvit-reddit-catalog.md) — Devvit app on **r/NSFWDroidHub** polls `/api/feeds/reddit-catalog`.

**Optional (OAuth):** Phase 1 droplet code behind env flags — **off by default**. Same ingest → outbox → drain as [social-mastodon-pillowfort.md](social-mastodon-pillowfort.md). Use only if Reddit approves prefs/apps for your account; otherwise use Devvit, not both at high volume.

**Strategy:** [@nsfwdroid Mastodon](https://mastodon.social/@nsfwdroid) is a low-risk discovery beacon. **Reddit is higher risk:** subs ban self-promo, sitewide spam rules are strict, and a blast bot can burn the account in a day. We automate **your home sub** first; **other subs** only from an **explicit allowlist** with low daily caps.

---

## What we will / will not automate

| OK | Not OK |
| --- | --- |
| **r/NSFWDroidHub** (home sub) — new game links after ingest | Crawling “every NSFW sub” and auto-submitting |
| **Allowlisted** subs where **you** confirmed promo/self-post rules | High-frequency duplicate links across subs |
| Same copy as Mastodon: title + `https://www.nsfwdroid.com/game/{slug}` | Link-only drive-by with no sub participation |
| Rate limits + `SOCIAL_DRY_RUN` + outbox audit | NSFW imagery as Reddit-hosted media (link posts only) |

Treat **cross-posts as permissioned**, not discoverable. When in doubt, post manually once, note mod response, then add the sub to `REDDIT_CROSSPOST_SUBREDDITS`.

---

## Phase plan

1. **Phase 1 (implemented):** `REDDIT_ENABLED=1` posts **link submissions** to `REDDIT_HOME_SUBREDDIT` via outbox drain after ingest.
2. **Phase 2:** Optional **allowlist** subs (`REDDIT_CROSSPOST_SUBREDDITS`) — one outbox row per `(listing, sub)`; stricter daily cap (`REDDIT_MAX_CROSSPOSTS_PER_DAY`).
3. **Phase 3 (manual):** Weekly “what’s new” text post or mod-approved templates — not fully automated until you vet subs.

---

## Reddit app setup (one-time)

1. Log into the **Reddit account** that will own the bot (use a dedicated account, not personal).
2. [reddit.com/prefs/apps](https://www.reddit.com/prefs/apps) → **Create app** → type **script** (personal/script use).
3. Note **client id** (under app name) and **client secret**.
4. Mint a **refresh token** with scopes `identity submit read` (script flow):

```bash
REDDIT_CLIENT_ID=... REDDIT_CLIENT_SECRET=... \
REDDIT_USERNAME=... REDDIT_PASSWORD=... \
npx tsx scripts/reddit-oauth-refresh-token.ts
```

5. Store on droplet (`/etc/nsfwdroid.env`, never commit). **Community copy & rules:** [reddit-nsfwdroid-hub.md](reddit-nsfwdroid-hub.md).

```bash
REDDIT_ENABLED=0                    # flip after sub exists + dry-run OK
REDDIT_HOME_SUBREDDIT=NSFWDroidHub  # no r/ prefix
REDDIT_CLIENT_ID=...
REDDIT_CLIENT_SECRET=...
REDDIT_REFRESH_TOKEN=...
# Optional cross-post allowlist (comma-separated, no r/):
# REDDIT_CROSSPOST_SUBREDDITS=LewdGames,NSFWgaming
REDDIT_MAX_CROSSPOSTS_PER_DAY=1
SOCIAL_REDDIT_MAX_PER_DAY=5
```

6. **Create the subreddit** in Reddit UI (or request one); make the bot account a **mod** on the home sub.
7. Dry-run: `SOCIAL_DRY_RUN=1 npx tsx scripts/social-drain.ts`

---

## Ops

- Logs: `/var/log/nsfwdroid-social.log` (same as Mastodon).
- Outbox: `social_outbox` rows with `platform=reddit`, `post_target` = subreddit name (empty string = home sub).
- Health: optional `HEALTH_SOCIAL_OUTBOX=1` on `/api/health`.

---

## Related

- [social-engagement-playbook.md](social-engagement-playbook.md) — inbound model (update when Reddit goes live).
- [directory-submissions.md](directory-submissions.md) — higher ROI manual outreach alongside social.