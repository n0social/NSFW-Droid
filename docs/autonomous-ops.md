# Autonomous operations (owner handoff)

This page is the **single checklist** for what NSFW Droid does **without a human**, which **environment variables must exist** on the production droplet, how **ops alerts** reach the owner, and what stays **manual** after merge/deploy.

**Production:** https://www.nsfwdroid.com on DigitalOcean (`159.203.136.220`). Deep deploy steps: [deploy-droplet.md](deploy-droplet.md). Small-droplet constraints: [ops-droplet-512mb.md](ops-droplet-512mb.md).

---

## What runs without a human

These jobs are installed from `deploy/cron.d/` via `scripts/install-droplet-cron.sh` (or `deploy/bootstrap-droplet.sh` on first bootstrap). All times below are as defined in the cron files; the droplet OS clock should stay on **UTC** except where `CRON_TZ` is set.

### Cron schedule

| Schedule | Cron file | Script / command | Site impact | Ops email |
| --- | --- | --- | --- | --- |
| **Every 5 min** | `nsfwdroid-watchdog` | `scripts/ensure-nsfwdroid.sh` | Restarts `nsfwdroid` if unit down or local `/api/health` fails; skips when weekly or catalog maintenance locks exist | On **failed** restart or **health still bad** after restart (deduped) |
| **Every 5 min** | `nsfwdroid-caddy-watchdog` | `scripts/ensure-caddy.sh` | Restarts **Caddy** if the reverse-proxy unit is inactive | On **failed** restart or still inactive after restart (deduped) |
| **Daily 06:00, 14:00, 22:00 UTC** | `nsfwdroid-ingest` | `catalog-maintenance.sh` → `catalog-ingest-cron.sh` | Brief stop/start around PGlite work (~minutes) | If `INGEST_ALERT_ZERO_NEW_RUNS` set and last N ingests added 0 candidates |
| **Daily 10:00 UTC** | `nsfwdroid-sale-scan` | `sale-scan-cron.sh` → `catalog-maintenance.sh` → `scan-listing-sales.ts` | Brief stop/start. **Not** part of ingest. Marks itch/Steam discounts and clears them when the discount ends | No |
| **Tue 02:00 UTC** | `nsfwdroid-maintenance-notice` | `scripts/maintenance-notice.sh` | Amber **banner** (site still up); `maintenanceNotice` on `/api/health` | Optional 1h warning before weekly window |
| **Tue 03:00–04:00 UTC** | `nsfwdroid-weekly-maintenance` | `scripts/weekly-maintenance.sh` → `weekly-maintenance-inner.sh` | **Maintenance page** while `nsfwdroid` stopped (Caddy 502/503/504 path) | Start, failure, and success emails (daily keys) |
| **Fri 21:00 America/New_York** | `nsfwdroid-weekly-newsletter` | Hourly Saturday UTC; script sends only in that Eastern hour, then `catalog-maintenance.sh` → `send-weekly-newsletter.ts` | Brief stop/start for PGlite | On preflight or send failure (a recorded successful week does not alert) |
| **Daily 07:15 UTC** | `nsfwdroid-gsc-sync` | `scripts/gsc-sync.ts` | None (reads GSC API, writes cache file) | No (see `/admin/search`; requires `GSC_SERVICE_ACCOUNT_JSON`) |

### Human-scheduled changes (DNS, deploy, maintenance)

**Agents and operators:** Before asking the owner to change nameservers, run `./scripts/cloud-agent-deploy-droplet.sh`, or do anything that may cause **502/503**, **brief catalog downtime**, or **confusing DNS flips**, call out the windows below and suggest scheduling when traffic is lowest.

Times in **America/New_York** (`NEWSLETTER_WEEKLY_TZ` / default site timezone). Droplet cron uses **UTC** unless `CRON_TZ` is set on a job.

| Window | When (Eastern) | What already happens | Good for owner-initiated work |
| --- | --- | --- | --- |
| **Weekly maintenance** | **Mon ~11:00 PM – Tue ~12:00 AM** (Tue 03:00–04:00 **UTC**) | Full maintenance page; `nsfwdroid` stopped | DB/catalog work, risky deploys, long Caddy changes |
| **Maintenance notice** | **Mon ~10:00 PM** (Tue 02:00 **UTC**) | Amber banner only | Communicate upcoming work |
| **Ingest** | **~2:00 AM, ~10:00 AM, ~6:00 PM** Eastern (06:00 / 14:00 / 22:00 **UTC**) | Brief stop/start (~minutes) | Avoid overlapping manual deploys |
| **Sale scan** | **~5:00 AM** Eastern (10:00 **UTC**) | Brief stop/start. Own cron, separate from ingest | Avoid overlapping manual deploys |
| **Friday newsletter** | **Fri 9:00 PM** Eastern | Brief stop/start | Avoid if possible |

**DNS / Cloudflare nameserver changes** can cause mixed resolver behavior for hours; prefer **late evening Eastern** or the **weekly maintenance** window. See [cloudflare.md](cloudflare.md).

**Deploy** (`cloud-agent-deploy-droplet.sh`) restarts the app (~seconds of blip); still best during low traffic or right after weekly maintenance.

**Future SFW subdomain (`sfw.nsfwdroid.com`):** planning doc only — DNS + Caddy block + optional second ingest cron; cutover should use the windows above. See [sfw-subdomain-catalog.md](sfw-subdomain-catalog.md).

### Inside each ingest run (`catalog-ingest-cron.sh`)

When the ingest cron fires, the inner script (always via `catalog-maintenance.sh`) automatically:

1. `db-migrate.ts`
2. `recycle-stale-listings.ts --apply`
3. Sample link check (`check-listing-links.ts --apply`, default **20** listings; `LINK_CHECK_SAMPLE_PER_INGEST=0` disables)
4. `ingest-all.ts` (itch + Steam + optional affiliate)
5. Optional social queue (`social-enqueue.ts` / `social-drain.ts`) when Mastodon/Bluesky/Pillowfort/Reddit env flags are on
6. `check-ingest-stale.sh` (ops email when configured)

The sale scan is a different cron (`nsfwdroid-sale-scan`, 10:00 UTC). It does not run inside ingest. It reads itch’s on-sale RSS and Steam’s US `price_overview`, writes `listing.sale_percent`, and leaves a source alone if that source’s fetch fails. Cards then show the SALE chibi.

### Other automatic recovery (not cron)

| Mechanism | Behavior |
| --- | --- |
| **systemd** `nsfwdroid.service` | `Restart=always` on crash/OOM; `ExecStartPre` removes stale `postmaster.pid` |
| **Watchdog** | Stale PGlite lock cleanup + `systemctl restart` before emailing; clears **orphaned** `data/.catalog-maintenance.lock` when the PID is dead or the lock is older than `CATALOG_MAINT_LOCK_MAX_AGE_SEC` (default 2h) so ingest crashes do not leave the site down until manual restart |
| **Release archive** | After healthy deploy: `archive-deploy-release.sh` → `.release-archives/` under the app dir (src + `.next` + lockfile; retain **3** by default). Pre-replace snapshot when health OK before tarball extract |
| **Auto-rollback** | Optional (`AUTO_ROLLBACK=1`): after **24h** sustained unhealthy health (watchdog), `rollback-deploy-release.sh previous --ingest` once per outage — see [backups.md](backups.md) |

There is **no GitHub Actions deploy** and **no auto-merge** to production. Merging to `main` updates the repo only until something runs `scripts/cloud-agent-deploy-droplet.sh` (or a human deploy on the droplet).

---

## Environment variables that must exist

Secrets live in **`/etc/nsfwdroid.env`** on the droplet (never commit). Local dev uses `.env` from [`.env.example`](../.env.example).

### Tier A — production storefront (required)

| Variable | Why |
| --- | --- |
| `NODE_ENV=production` | Production behavior, default auto-publish policy |
| `NEXT_PUBLIC_SITE_URL` | Canonical URLs, newsletter links, metadata |
| `ADMIN_PASSWORD` | Admin password (second step on `admin.nsfwdroid.com`) |
| `CF_ACCESS_TEAM_DOMAIN` | Cloudflare Access team host. Set with `CF_ACCESS_AUD` in production ([admin-access.md](admin-access.md)) |
| `CF_ACCESS_AUD` | Access application audience tag. Unset both to keep password-only login |
| Firebase **client** `NEXT_PUBLIC_FIREBASE_*` | As needed for features you ship (GA uses `NEXT_PUBLIC_GA_MEASUREMENT_ID`) |

Rebuild + restart after any `NEXT_PUBLIC_*` change (`npm run build` on deploy).

### Tier B — owner alerts (strongly recommended)

Without these, scripts **log and skip email**; outages may go unnoticed until you check the site.

| Variable | Why |
| --- | --- |
| `ALERT_EMAIL_TO` | **Owner inbox** for all ops alerts (use an address you read on your phone) |
| `ALERT_EMAIL_FROM` | From line (e.g. `NSFW Droid <alerts@nsfwdroid.com>`) |
| `ALERT_EMAIL_TRANSPORT` | `sendmail` (droplet Exim default) or `smtp` with `SMTP_*` |
| `WATCHDOG_RESTART` | `1` (default) — `ensure-nsfwdroid.sh` restarts the app; `0` = alert only |
| `CADDY_WATCHDOG_RESTART` | `1` (default) — `ensure-caddy.sh` restarts Caddy; `0` = alert only |
| `AUTO_ROLLBACK` | `0` (default) — set `1` to restore previous release + ingest after sustained outage |
| `AUTO_ROLLBACK_AFTER_HOURS` | `24` — unhealthy window before auto-rollback |
| `DEPLOY_RETAIN_RELEASES` | `3` — lightweight release tarballs kept on disk |
| Local Exim `sendmail` (default) **or** `SMTP_*` with `ALERT_EMAIL_TRANSPORT=smtp` | Delivery — see [deploy-droplet.md § Ops email alerts](deploy-droplet.md#ops-email-alerts) |

Preflight on the droplet (no secrets printed): `./scripts/verify-droplet-ops-env.sh` then `./scripts/ops-alert-email-test.sh`.

Optional tuning: `ALERT_DEDUPE_MINUTES` (default 30), `INGEST_ALERT_ZERO_NEW_RUNS=3` for stale-ingest warnings.

### Tier C — feature flags (only if you use the feature)

| Feature | Variables |
| --- | --- |
| **Member newsletter** | `NEWSLETTER_ENABLED=1`, `NEWSLETTER_TRANSPORT=sendmail`, `NEWSLETTER_FROM` / `ALERT_EMAIL_FROM`, Exim DKIM DNS, `SESSION_SECRET` or `NEWSLETTER_TOKEN_SECRET` |
| **Firebase favorites / sessions** | `FIREBASE_SERVICE_ACCOUNT_JSON`, `SESSION_SECRET` |
| **Steam ingest** | `STEAM_WEB_API_KEY` (recommended) |
| **Social posting** | `SOCIAL_MASTODON_ENABLED` / `SOCIAL_BLUESKY_ENABLED` / `SOCIAL_ENQUEUE_ENABLED`, `MASTODON_*`, `BLUESKY_*`, etc. — [social-bluesky.md](social-bluesky.md) |
| **Display ads** | `NEXT_PUBLIC_ADS_ENABLED=1` + ExoClick `NEXT_PUBLIC_EXOCLICK_*` (build-time) |

### Cloud Agent deploy (agent VM secrets, not on droplet)

**Required for autonomous deploy/analytics:** [docs/cloud-agent-droplet-ssh.md](cloud-agent-droplet-ssh.md) — public key in git + tarball; private key only in Cursor environment secrets; droplet syncs on release via `nsfwdroid-install-agent-ssh-key.sh`.

| Secret / var | Purpose |
| --- | --- |
| `CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY` | **Required.** SSH private key matching `deploy/cursor-cloud-agent-nsfwdroid.pub` (fingerprint in `deploy/cursor-cloud-agent-nsfwdroid.fingerprint`) |
| `NSFWDROID_DEPLOY_SSH_USER` | Optional; defaults to `nsfwdroid-deploy`. Set `root` only during [SSH migration](deploy-droplet.md). |

Production `NEXT_PUBLIC_*` for builds must be available to the agent at **build** time (typically sourced from droplet env or documented copies — never committed).

---

## How alerts reach the owner (phone and email)

NSFW Droid does **not** send SMS or push notifications directly. All **automated ops alerts** go through **`scripts/alert-email.sh`** to **`ALERT_EMAIL_TO`**.

### Getting alerts on your phone

1. Set `ALERT_EMAIL_TO` to an address you read on your phone (personal Gmail, iCloud, etc.).
2. Enable **push notifications** for that mailbox (iOS Mail, Gmail app, etc.).
3. Optionally filter or star messages from `ALERT_EMAIL_FROM` so watchdog failures stand out.

### What sends ops email

| Source | Typical subject / key |
| --- | --- |
| `ensure-nsfwdroid.sh` | Watchdog could not restart; recovery incomplete (`watchdog-*`) |
| `auto-rollback-deploy.sh` | Auto-rollback succeeded or failed (`auto-rollback-*`) |
| `ensure-caddy.sh` | Caddy inactive; restart failed (`caddy-watchdog-*`) |
| `weekly-maintenance.sh` | Weekly maintenance started / failed / complete (`weekly-maintenance-*`) |
| `maintenance-notice.sh` | Optional Tuesday pre-window warning |
| `check-ingest-stale.sh` | Ingest added zero new candidates N times (`ingest-zero-new-*`) |

**Deduping:** same `--key` at most once per `ALERT_DEDUPE_MINUTES` (default 30) under `ALERT_DEDUPE_DIR` (`/var/lib/nsfwdroid/alert-dedupe`).

**Member newsletter** uses the same Exim `sendmail` path as ops alerts — see [newsletter-exim-runbook.md](newsletter-exim-runbook.md), [reward_program.md](reward_program.md), and [newsletter-manual-test.md](newsletter-manual-test.md).

### If you are not getting mail

1. Confirm `ALERT_EMAIL_TO` is set in `/etc/nsfwdroid.env` (this is the **only** recipient for ops and newsletter-failure alerts).
2. Test from the droplet: `cd /var/www/nsfwdroid && ./scripts/ops-alert-email-test.sh` — see [deploy-droplet.md § Ops email alerts](deploy-droplet.md#ops-email-alerts) for Gmail deliverability notes.
3. Check Exim (`/var/log/exim4/mainlog`) or SMTP logs; `alert-email.sh` **exits non-zero** when sendmail/SMTP cannot deliver.
4. On Gmail, check **Spam** once and “Report not spam” for `ALERT_EMAIL_FROM` so watchdog mail stays in Primary.
5. Inspect `/var/log/nsfwdroid-*.log` and `journalctl -u nsfwdroid`.

---

## Merge and deploy checklist

### Automated (no owner action per release)

| Step | Where |
| --- | --- |
| Ingest, migrate, recycle, link sample | Ingest cron |
| Watchdog restart + alert on sustained failure | Watchdog cron |
| Tuesday banner + weekly integrity window | Maintenance crons |
| Friday newsletter send (when enabled) | Newsletter cron |
| systemd crash restart | `nsfwdroid.service` |

### Manual — code path (every production release)

| Step | Who | Command / action |
| --- | --- | --- |
| Review + **merge PR** to `main` | Owner (or delegate) | GitHub UI |
| **Deploy** built app to droplet | Cloud Agent or owner | `./scripts/cloud-agent-deploy-droplet.sh` ([§4b](deploy-droplet.md#4b-cloud-agent-release-code--build)) |
| Verify health | Agent or owner | `curl -sI https://www.nsfwdroid.com/api/health` |

Deploy script stops `nsfwdroid`, extracts tarball + `node_modules`, runs finish (`systemctl start` or `nsfwdroid-deploy-release.sh`), and checks local health.

### Manual — when specific files change

| Change in repo | Extra step on droplet |
| --- | --- |
| `deploy/cron.d/*` | `./scripts/install-droplet-cron.sh` or `./scripts/cloud-agent-droplet-install-cron.sh` from agent |
| `deploy/nsfwdroid.service` | `cp` to `/etc/systemd/system`, `daemon-reload`, `restart` |
| `deploy/Caddyfile` or `maintenance.html` | Copy to `/etc/caddy`, `systemctl reload caddy` |
| `/etc/nsfwdroid.env` only (no `NEXT_PUBLIC_*`) | `systemctl restart nsfwdroid` |
| `NEXT_PUBLIC_*` or app code | Full deploy (rebuild on agent) |

### Manual — rare / one-time

| Task | Reference |
| --- | --- |
| DNS, first bootstrap, SSH keys | [deploy-droplet.md](deploy-droplet.md) §1–4 |
| Non-root deploy user migration | `deploy/setup-droplet-deploy-user.sh` |
| Exim / newsletter DNS | [deploy-droplet.md](deploy-droplet.md) Security / Exim |
| Backups | [backups.md](backups.md) |

### Cloud Agent workflow (typical)

1. Branch → implement → push → open PR (include chat summary + PR body per [AGENTS.md](../AGENTS.md)).
2. Owner merges when satisfied.
3. Agent (or owner) runs deploy script from `main` checkout with SSH + build env configured.
4. If cron definitions changed in that release, install cron before considering the release done.

---

## Quick health signals

| Check | Good signal |
| --- | --- |
| Public | `curl -sI https://www.nsfwdroid.com/api/health` → HTTP 200 |
| JSON body | `"status":"ok"`, `"healthy":true`, sensible `catalog.listingCount` |
| Logs | `/var/log/nsfwdroid-ingest.log`, `nsfwdroid-watchdog.log`, `nsfwdroid-caddy-watchdog.log`, `journalctl -u nsfwdroid`, `journalctl -u caddy` |

When in doubt, start with [deploy-droplet.md](deploy-droplet.md) runbooks (ingest, watchdog, weekly window).
