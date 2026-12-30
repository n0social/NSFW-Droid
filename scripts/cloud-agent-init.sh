#!/usr/bin/env bash
# Cloud Agent VM boot: wire droplet SSH from CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY.
# Intended as the environment.json "start" command (runs every agent session).
# Always exits 0 so agent startup is never blocked.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=cloud-agent-droplet-ssh-vars.sh
source "${SCRIPT_DIR}/cloud-agent-droplet-ssh-vars.sh"

STATUS_DIR="${HOME}/.cache/nsfwdroid"
STATUS_FILE="${STATUS_DIR}/droplet-ssh.status"
mkdir -p "$STATUS_DIR"

write_status() {
  printf '%s\n' "$1" >"$STATUS_FILE"
}

if [[ -z "${CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY:-}" ]]; then
  write_status "missing_secret"
  echo "nsfwdroid: set Cursor secret CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY for deploy SSH (docs/cloud-agent-droplet-ssh.md)." >&2
  exit 0
fi

export CLOUD_AGENT_SSH_SKIP_CONNECT_TEST=1
if ! "${SCRIPT_DIR}/cloud-agent-ssh-setup.sh" >&2; then
  write_status "setup_failed"
  echo "nsfwdroid: deploy SSH setup failed — fix the environment secret (full ed25519 private key)." >&2
  exit 0
fi

if ssh -o BatchMode=yes -o ConnectTimeout=12 "${NSFWDROID_SSH_HOST_ALIAS}" "echo ok" >/dev/null 2>&1; then
  write_status "ready"
  echo "nsfwdroid: droplet SSH ready → ./scripts/droplet-ssh.sh or ssh ${NSFWDROID_SSH_HOST_ALIAS}"
else
  write_status "key_ok_login_failed"
  echo "nsfwdroid: key on this VM is OK but droplet rejected login." >&2
  echo "  On DO web console (root): sudo /usr/local/sbin/nsfwdroid-install-agent-ssh-key.sh" >&2
fi

exit 0