# Site backups

## What is backed up

| Asset | Launch snapshot | Notes |
| --- | --- | --- |
| PGlite catalog (`data/catalog/`) | Yes | Critical; 658 listings at launch |
| Next build (`.next/`) | Yes | Matches deployed `next start` |
| App source (`src/`, `scripts/`, `deploy/`, etc.) | Yes | Excludes `node_modules` |
| Lockfile (`package-lock.json`) | Yes | Restore with `npm ci --omit=dev` |
| Deploy markers (`.deploy-sha`, `.deploy-commit`) | Yes | Git commit for this release |
| `/etc/nsfwdroid.env` | **No** | Copy manually to a secrets store; never commit |

## Where backups live

| Location | Purpose |
| --- | --- |
| **Git tag** `site_launch_01_default` | Immutable code state at launch (commit on `main`) |
| **Git tag** `site_save_20251119_ads_sale` | Save state: ads runtime + sale markers + deploy prepare (`aa2cddc` on `main`) |
| **Droplet** `/var/backups/nsfwdroid/site_launch_01_default/` | Manifest + `latest.tar.gz` symlink to dated tarball |
| **Droplet** `/var/backups/nsfwdroid/site_launch_01_default_YYYYMMDD.tar.gz` | Full launch archive |
| **Droplet** `/var/backups/nsfwdroid/site_save_20251119_ads_sale_*` | Create with `./scripts/backup-site-launch.sh site_save_20251119_ads_sale` (root) |

DigitalOcean droplet **volume snapshots** are mentioned in [architecture.md](architecture.md) as a future ops item; there is no automated DO backup job in-repo yet.

## Per-deploy release archives (lightweight rollback)

On each **successful** deploy (and **before** replacing a healthy tree), the droplet archives:

`src`, `.next`, `package.json`, `package-lock.json`, `.deploy-commit`, `.deploy-sha`

| Location | Purpose |
| --- | --- |
| `/var/www/nsfwdroid/.release-archives/*.tar.gz` | Rotating history (`DEPLOY_RETAIN_RELEASES`, default **3**); override with `NSFWDROID_RELEASE_DIR` |
| `releases/latest.tar.gz` | Symlink to newest archive |
| `releases/index.log` | Append-only index |

**Catalog (`data/catalog/`) is not in these archives** — rollback keeps the live catalog, runs `db-migrate.ts`, and optional ingest. For full DB+app snapshots use `backup-site-launch.sh`.

### Manual rollback

On the droplet as **root**:

```bash
cd /var/www/nsfwdroid
./scripts/rollback-deploy-release.sh previous           # restore prior healthy commit
./scripts/rollback-deploy-release.sh previous --ingest  # + catalog-ingest-cron (migrate, ingest, hooks)
./scripts/rollback-deploy-release.sh <commit-prefix> --dry-run
```

### Auto-rollback (opt-in)

When `AUTO_ROLLBACK=1` in `/etc/nsfwdroid.env`, the **5‑minute watchdog** tracks sustained outage in `data/.watchdog-outage-since`. After **`AUTO_ROLLBACK_AFTER_HOURS`** (default **24**) of failed health (excluding maintenance locks), it runs `rollback-deploy-release.sh previous --ingest` once per outage and emails the outcome. **Default is off** until you enable it after at least one good deploy has been archived.

## Create a launch snapshot

On the production droplet (as root):

```bash
cd /var/www/nsfwdroid
chmod +x scripts/backup-site-launch.sh
./scripts/backup-site-launch.sh site_launch_01_default
```

Default name is `site_launch_01_default` if omitted. Expect a short stop/start around the PGlite tar (via `catalog-maintenance.sh`).

## Restore (one-liner sketch)

```bash
# On droplet: extract launch tarball, reinstall deps, restore env separately, restart
tar -xzf /var/backups/nsfwdroid/site_launch_01_default_YYYYMMDD.tar.gz -C /var/www && \
  cd /var/www/nsfwdroid && npm ci --omit=dev && systemctl restart nsfwdroid
```

Ensure `/etc/nsfwdroid.env` exists before restart. Verify: `curl -sf http://localhost:3000/api/health | jq .`

## Inventory (repo + droplet)

- **Repo:** `scripts/backup-site-launch.sh`, this doc, annotated git tag `site_launch_01_default` → `ff3927b`.
- **Droplet:** `/var/backups/nsfwdroid/site_launch_01_default*` (launch archive); otherwise only default Ubuntu `/var/backups/dpkg.*`.
- **GitHub releases:** none for site snapshots (tags only).
