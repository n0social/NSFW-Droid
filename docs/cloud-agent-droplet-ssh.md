# Permanent Cloud Agent → droplet SSH

Cloud Agents need SSH to deploy, pull analytics, and install cron. Access is **not** DigitalOcean dashboard SSH keys — it is a **dedicated deploy key** on user `nsfwdroid-deploy`.

## Quick start (phone-friendly)

**One-time (owner, ~2 minutes)**

1. **Cursor:** Environments → **n0social/NSFW-Droid** → Secrets → `CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY` = full contents of `~/.ssh/cursor-cloud-agent-nsfwdroid` (generate with `./scripts/cloud-agent-ssh-keygen.sh` if needed; `cat` that file locally — never in chat).
2. **New agent run** (secrets load at boot).
3. **Droplet (only if SSH still fails):** DigitalOcean → droplet → **Launch Droplet Console** (root) → run:
   ```bash
   sudo /usr/local/sbin/nsfwdroid-install-agent-ssh-key.sh
   ```
   (Fallback if sbin missing: `sudo /var/www/nsfwdroid/deploy/nsfwdroid-install-agent-ssh-key.sh`)

**Every agent session after that**

Set the Cloud Agent environment **`start`** command to `./scripts/cloud-agent-init.sh` (see [environment.json proposal](#environment-start-auto-init) below). New agents then wire SSH **on boot** — no manual setup step.

```bash
./scripts/droplet-ssh.sh status   # ready | missing_secret | key_ok_login_failed
./scripts/droplet-ssh.sh          # interactive shell
./scripts/droplet-ssh.sh run hostname
```

Shorter: `npm run droplet` (same as `./scripts/droplet-ssh.sh`).

Deploy and cron install scripts still call `cloud-agent-ssh-setup.sh` internally; `droplet-ssh.sh` is the human shortcut.

### Environment `start` (auto-init)

In **Cloud Agents → Environments → n0social/NSFW-Droid**, set:

```json
{
  "platform": "ubuntu",
  "install": "npm ci",
  "start": "./scripts/cloud-agent-init.sh"
}
```

- **`install`** — unchanged dependency bootstrap (build time; secrets are **not** available yet).
- **`start`** — runs when each agent VM boots; reads `CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY` and writes `~/.ssh` + `ssh nsfwdroid-droplet`.

After saving, trigger a **new environment build**, then start a new agent.

## Permanent model (three parts)

| Part | Where | What |
| --- | --- | --- |
| **Public key** | Git `deploy/cursor-cloud-agent-nsfwdroid.pub` + tarball on droplet | Committed; shipped on every deploy |
| **Private key** | Cursor **Environment secret** only | `CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY` — never in git or chat |
| **Server** | `/home/nsfwdroid-deploy/.ssh/authorized_keys` | Synced from the `.pub` in the app tree |

Expected fingerprint (verify both sides): see `deploy/cursor-cloud-agent-nsfwdroid.fingerprint`.

## One-time owner setup

### 1. Cursor environment (required for every agent VM)

1. Open **Cloud Agents → Environments → n0social/NSFW-Droid → Secrets**.
2. Add **`CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY`** = paste the **entire** private key file (multiline, usually 400+ characters). It must include the real base64 body between `BEGIN` and `END` — not doc placeholders like `…`.
3. Start a **new** agent run (secrets inject at VM boot).

If you lost the private key, see **Key rotation** below — do not keep installing new public keys without updating this secret.

### 2. Droplet (tarball deploy — no git)

Production `/var/www/nsfwdroid` is **not** a git clone. Do **not** `git pull` there.

After the app tree contains `deploy/cursor-cloud-agent-nsfwdroid.pub` (from deploy or manual sync):

```bash
# as root on nsfw-droid (159.203.136.220)
sudo /usr/local/sbin/nsfwdroid-install-agent-ssh-key.sh
# or, if sbin helper missing:
sudo /var/www/nsfwdroid/deploy/nsfwdroid-install-agent-ssh-key.sh
```

One-time user + sudo (if never done):

```bash
sudo /var/www/nsfwdroid/deploy/setup-droplet-deploy-user.sh
```

Confirm:

```bash
ssh-keygen -lf /home/nsfwdroid-deploy/.ssh/authorized_keys | grep cursor-cloud-agent
ssh-keygen -lf /var/www/nsfwdroid/deploy/cursor-cloud-agent-nsfwdroid.pub
# fingerprints must match deploy/cursor-cloud-agent-nsfwdroid.fingerprint
```

### 3. Agent verify

```bash
./scripts/cloud-agent-ssh-setup.sh
# → ssh ok (nsfwdroid-deploy)
```

Or: `./scripts/verify-cloud-agent-ssh-ready.sh`

## Ongoing: deploy keeps the server in sync

`deploy/nsfwdroid-deploy-release.sh` re-runs `nsfwdroid-install-agent-ssh-key.sh` after each successful release so the droplet always matches the `.pub` in the deployed tarball.

### Prepare-before-tar invariant (nsfwdroid-deploy)

For releases over SSH as `nsfwdroid-deploy`, `scripts/cloud-agent-deploy-droplet.sh` **stops** the app, then runs **`sudo /usr/local/sbin/nsfwdroid-deploy-prepare-tarball.sh`** (ownership reset so the deploy user can extract tarballs). **Tar extract must not run** if prepare fails — the app would stay stopped with a half-updated tree (**502**). The deploy script aborts on prepare failure and attempts `systemctl start nsfwdroid`. The `/usr/local/sbin/*` helpers delegate to `deploy/*.sh` via `nsfwdroid-deploy-sbin-wrapper.sh` (runs non-executable targets with `bash` as a safety net).

## Key rotation

Only when the private key is compromised or lost:

1. On a Cloud Agent: `./scripts/cloud-agent-ssh-keygen.sh` → commit + push `deploy/cursor-cloud-agent-nsfwdroid.pub` and update `deploy/cursor-cloud-agent-nsfwdroid.fingerprint` (`ssh-keygen -lf` the new pub).
2. Update **`CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY`** in the Cursor environment (new private key).
3. Deploy to droplet **or** as root:  
   `sudo /usr/local/sbin/nsfwdroid-install-agent-ssh-key.sh /var/www/nsfwdroid/deploy/cursor-cloud-agent-nsfwdroid.pub`
4. New agent run → `./scripts/cloud-agent-ssh-setup.sh`

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `Permission denied (publickey)` | Fingerprints differ: compare droplet `authorized_keys`, tarball `.pub`, and agent private key (via `verify-cloud-agent-ssh-ready.sh`). |
| `No key at ~/.ssh/cursor-cloud-agent-nsfwdroid` | Set `CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY` and start a new agent. |
| `fatal: not a git repository` on droplet | Expected — use `nsfwdroid-install-agent-ssh-key.sh`, not `git pull`. |
| DO UI shows no agent key | Expected — key is only in `nsfwdroid-deploy` authorized_keys. |