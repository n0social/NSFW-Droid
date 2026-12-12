#!/usr/bin/env bash
# Emergency on-droplet install when app tree pub is stale — matches committed deploy/*.pub on git main.
# Run as root on nsfw-droid: bash /var/www/nsfwdroid/scripts/droplet-install-agent-ssh-key-inline.sh
# Prefer: sudo /usr/local/sbin/nsfwdroid-install-agent-ssh-key.sh after deploy ships new tarball.
set -euo pipefail
APP_DIR="${NSFWDROID_APP_DIR:-/var/www/nsfwdroid}"
PUB="${APP_DIR}/deploy/cursor-cloud-agent-nsfwdroid.pub"
if [[ -f "$PUB" ]] && [[ -x /usr/local/sbin/nsfwdroid-install-agent-ssh-key.sh ]]; then
  exec /usr/local/sbin/nsfwdroid-install-agent-ssh-key.sh "$PUB"
fi
if [[ -f "$PUB" ]] && [[ -x "${APP_DIR}/deploy/nsfwdroid-install-agent-ssh-key.sh" ]]; then
  exec "${APP_DIR}/deploy/nsfwdroid-install-agent-ssh-key.sh" "$PUB"
fi
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [[ -f "${SCRIPT_DIR}/../deploy/cursor-cloud-agent-nsfwdroid.pub" ]]; then
  exec "${SCRIPT_DIR}/install-droplet-cloud-agent-ssh-key.sh"
fi
echo "No pub file in ${APP_DIR}/deploy — deploy latest tarball or use cloud-agent-authorized-keys-line.sh from a laptop." >&2
exit 1