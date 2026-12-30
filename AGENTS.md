# Agent instructions (NSFW Droid)

## Owner handoff / autonomous ops

**Canonical playbook:** [docs/autonomous-ops.md](docs/autonomous-ops.md) — cron table, required droplet env vars, how ops alerts reach the owner’s email (phone via mail push), and **merge vs deploy** (what is automated on the droplet vs what still needs a human or Cloud Agent).

**Agents should know:**

- **Droplet SSH (required):** Secret **`CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY`** matching `deploy/cursor-cloud-agent-nsfwdroid.pub`. Environment **`start`** should be `./scripts/cloud-agent-init.sh` (auto-wire on boot). Check `./scripts/droplet-ssh.sh status`; shell via `./scripts/droplet-ssh.sh` or `npm run droplet`. Full setup: [docs/cloud-agent-droplet-ssh.md](docs/cloud-agent-droplet-ssh.md). Droplet has **no git** — install the public key with `sudo /usr/local/sbin/nsfwdroid-install-agent-ssh-key.sh`, not `git pull`.
- Production is a **DigitalOcean droplet**; releases use [docs/deploy-droplet.md](docs/deploy-droplet.md) §4b — `./scripts/cloud-agent-deploy-droplet.sh` (not CI auto-deploy).
- Droplet **cron** (`deploy/cron.d/`) runs ingest 3×/day UTC, watchdog every 5 min, Tuesday maintenance, optional Friday newsletter — details in autonomous-ops.
- After merging changes under `deploy/cron.d/`, run `./scripts/cloud-agent-droplet-install-cron.sh` or have the owner run `install-droplet-cron.sh` on the box.
- Ops alerts require `ALERT_EMAIL_TO` and local Exim `sendmail` (or optional `SMTP_*`) in `/etc/nsfwdroid.env`; there is no SMS integration.
- **Owner maintenance timing:** Before DNS cutovers, droplet deploys, or other work that may cause 502/503 or brief catalog downtime, remind the owner to use the windows in [docs/autonomous-ops.md](docs/autonomous-ops.md#human-scheduled-changes-dns-deploy-maintenance) (weekly Tue UTC maintenance, late-night Eastern, avoid ingest triples when possible).

## Mobile / phone workflow

When the user works from a phone, **every implementation turn** must include:

1. **Chat summary** — Short bullets: what changed, which files/areas, how to verify, any droplet env steps.
2. **PR body** — Same substance in the pull request description (not chat-only).

Keep chat summaries scannable (headers, bullets, PR numbers). Do not put secrets in chat or PRs.

## Deploy

Production droplet: see `docs/deploy-droplet.md` (§4b tarball release via `scripts/cloud-agent-deploy-droplet.sh`). Production is only **`159.203.136.220`** / `/var/www/nsfwdroid` (https://www.nsfwdroid.com) — confirm the host before deploy or SSH key changes.

After deploy, verify `https://www.nsfwdroid.com/api/health`. If the PR touched cron or systemd/Caddy deploy files, call out the extra manual steps from [docs/autonomous-ops.md](docs/autonomous-ops.md).

## Merch shop (paused)

The **NSFW Droid merch shop** (`/shop`, `/design/shop`, shop canvases) is **not** a Cursor Published App. Checkout is not live; the owner paused storefront work.

**Agents must not:**
- Call `publish-app` for shop routes, shop mockups, or a standalone “NSFW Droid Shop” app.
- Create or refresh shop **canvases** unless the owner explicitly asks for shop UI work.
- Nudge the owner to publish/unpublish shop in Cursor chat (no publish pills or preview links in summaries).

Catalog `/shop` on nsfwdroid.com stays `noindex` until the owner reopens storefront work.
