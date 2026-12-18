#!/usr/bin/env bash
# Release to production per docs/deploy-droplet.md §4b (small droplet — full node_modules tarball).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
# shellcheck source=cloud-agent-droplet-ssh-vars.sh
source "${SCRIPT_DIR}/cloud-agent-droplet-ssh-vars.sh"

HOST_ALIAS="${NSFWDROID_SSH_HOST_ALIAS}"
REMOTE_ROOT="${NSFWDROID_APP_DIR}"
DEPLOY_USER="${NSFWDROID_DEPLOY_SSH_USER}"
# Droplet /tmp is often a small tmpfs; node_modules.tgz exceeds it — upload on disk.
REMOTE_UPLOAD_DIR="${REMOTE_UPLOAD_DIR:-${REMOTE_ROOT}/.deploy-upload}"

"${SCRIPT_DIR}/cloud-agent-ssh-setup.sh"

if [[ "$DEPLOY_USER" == "root" ]]; then
  REMOTE_FINISH="chown -R www-data:www-data .
rm -rf .next/server/route-cache .next/server/app/sitemap.xml.body .next/server/app/sitemap.xml.meta
runuser -u www-data -- env PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin NPM_CONFIG_CACHE=/var/www/.npm npx --yes tsx scripts/db-migrate.ts
systemctl start nsfwdroid
sleep 3
curl -sfI http://127.0.0.1:3000/api/health | head -1
chmod +x scripts/archive-deploy-release.sh 2>/dev/null || true
./scripts/archive-deploy-release.sh --if-healthy || true"
else
  REMOTE_FINISH="sudo /usr/local/sbin/nsfwdroid-deploy-release.sh"
fi

cd "$ROOT_DIR"

echo "Installing dependencies (full tree for build)..."
npm ci

echo "Building Next.js app with production NEXT_PUBLIC_* from droplet..."
# shellcheck source=cloud-agent-load-droplet-public-env.sh
source "${SCRIPT_DIR}/cloud-agent-load-droplet-public-env.sh"
rm -rf .next
npm run build

DEPLOY_COMMIT="$(git rev-parse HEAD)"
printf '%s\n' "$DEPLOY_COMMIT" > .deploy-commit
printf '%s\n' "$DEPLOY_COMMIT" > .deploy-sha

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
SRC_TAR="/tmp/nsfwdroid-src-${STAMP}.tgz"
NM_TAR="/tmp/nsfwdroid-node_modules-${STAMP}.tgz"

tar czf "$SRC_TAR" \
  --exclude=node_modules \
  --exclude='data' \
  --exclude=.git \
  -C "$ROOT_DIR" .

echo "Packaging production node_modules..."
npm ci --omit=dev
tar czf "$NM_TAR" -C "$ROOT_DIR" node_modules

echo "Uploading to droplet (${REMOTE_UPLOAD_DIR}) as ${DEPLOY_USER}..."
ssh "${HOST_ALIAS}" "mkdir -p '${REMOTE_UPLOAD_DIR}'"
scp "$SRC_TAR" "$NM_TAR" "${HOST_ALIAS}:${REMOTE_UPLOAD_DIR}/"

if [[ "$DEPLOY_USER" == "root" ]]; then
  REMOTE_PRE_TAR="systemctl stop nsfwdroid || true"
else
  REMOTE_PRE_TAR='sudo /usr/local/sbin/nsfwdroid-deploy-stop.sh
if ! sudo /usr/local/sbin/nsfwdroid-deploy-prepare-tarball.sh; then
  echo "ERROR: nsfwdroid-deploy-prepare-tarball.sh failed; aborting deploy (not extracting tarballs)." >&2
  sudo /usr/local/sbin/nsfwdroid-deploy-release.sh 2>/dev/null || true
  exit 1
fi'
fi

ssh "${HOST_ALIAS}" bash -s <<EOF
set -euo pipefail
DEPLOY_LOCK="${REMOTE_UPLOAD_DIR}/.deploy.lock"
mkdir -p "${REMOTE_UPLOAD_DIR}"
exec 9>"\$DEPLOY_LOCK"
if ! flock -n 9; then
  echo "ERROR: another deploy holds \${DEPLOY_LOCK}; retry when it finishes." >&2
  exit 1
fi
cd "${REMOTE_ROOT}"
${REMOTE_PRE_TAR}
SRC="${REMOTE_UPLOAD_DIR}/$(basename "$SRC_TAR")"
NM="${REMOTE_UPLOAD_DIR}/$(basename "$NM_TAR")"
tar --overwrite -xzf "\$SRC"
tar --overwrite -xzf "\$NM"
rm -f "\$SRC" "\$NM"
${REMOTE_FINISH}
sudo /usr/local/sbin/nsfwdroid-install-droplet-cron.sh || echo "warn: install-droplet-cron failed (re-run via sudo on droplet)"
EOF

echo "Deploy finished. Verify: curl -sI https://www.nsfwdroid.com/api/health"
