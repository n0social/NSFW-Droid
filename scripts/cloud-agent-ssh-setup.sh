#!/usr/bin/env bash
# Wire Cloud Agent VM → production droplet SSH.
# Private key: Cursor env CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY (see docs/cloud-agent-droplet-ssh.md).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
# shellcheck source=cloud-agent-droplet-ssh-vars.sh
source "${SCRIPT_DIR}/cloud-agent-droplet-ssh-vars.sh"

SSH_DIR="${HOME}/.ssh"
KEY="${SSH_DIR}/cursor-cloud-agent-nsfwdroid"
HOST_ALIAS="${NSFWDROID_SSH_HOST_ALIAS}"
DEPLOY_USER="${NSFWDROID_DEPLOY_SSH_USER}"
PIN_FILE="${REPO_ROOT}/deploy/nsfwdroid-droplet.ssh_known_hosts"
PUB_FILE="${REPO_ROOT}/deploy/cursor-cloud-agent-nsfwdroid.pub"
FP_FILE="${REPO_ROOT}/deploy/cursor-cloud-agent-nsfwdroid.fingerprint"

mkdir -p "$SSH_DIR"
chmod 700 "$SSH_DIR"

if [[ -f "$PIN_FILE" ]]; then
  touch "$SSH_DIR/known_hosts"
  chmod 600 "$SSH_DIR/known_hosts"
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ -z "$line" || "$line" =~ ^[[:space:]]*# ]] && continue
    if ! grep -qF "$line" "$SSH_DIR/known_hosts" 2>/dev/null; then
      echo "$line" >> "$SSH_DIR/known_hosts"
    fi
  done < "$PIN_FILE"
fi

# Environment secret wins over a stale on-disk key — but never clobber a good key with a broken secret.
env_secret_usable() {
  local candidate="$1"
  [[ -n "$candidate" ]] || return 1
  [[ "${#candidate}" -ge 200 ]] || return 1
  [[ "$candidate" != *$'…'* ]] || return 1
  local tmp
  tmp="$(mktemp)"
  umask 177
  printf '%s\n' "$candidate" > "$tmp"
  chmod 600 "$tmp"
  ssh-keygen -y -f "$tmp" &>/dev/null
  local ok=$?
  rm -f "$tmp"
  return "$ok"
}

for var in \
  CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY \
  NSFWDROID_DEPLOY_SSH_PRIVATE_KEY \
  SSH_PRIVATE_KEY; do
  if [[ -n "${!var:-}" ]]; then
    if env_secret_usable "${!var}"; then
      umask 177
      printf '%s\n' "${!var}" > "$KEY"
      chmod 600 "$KEY"
    else
      echo "warning: ${var} is set but not a valid OpenSSH private key; keeping ${KEY} if present." >&2
      echo "  (Paste the full multiline key, not doc placeholders with … — see docs/cloud-agent-droplet-ssh.md.)" >&2
    fi
    break
  fi
done

if [[ ! -f "$KEY" ]]; then
  echo "No deploy private key." >&2
  echo "Set Cursor environment secret CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY" >&2
  echo "matching deploy/cursor-cloud-agent-nsfwdroid.pub (see docs/cloud-agent-droplet-ssh.md)." >&2
  exit 1
fi

if [[ -f "$PUB_FILE" ]]; then
  pub_fp="$(ssh-keygen -lf "$PUB_FILE" 2>/dev/null | awk '{print $2}')" || true
  key_fp="$(ssh-keygen -y -f "$KEY" 2>/dev/null | ssh-keygen -lf - 2>/dev/null | awk '{print $2}')" || true
  if [[ -n "$pub_fp" && -n "$key_fp" && "$pub_fp" != "$key_fp" ]]; then
    echo "error: private key fingerprint ${key_fp} does not match ${PUB_FILE} (${pub_fp})." >&2
    echo "Update CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY or rotate keys (docs/cloud-agent-droplet-ssh.md)." >&2
    exit 1
  fi
  if [[ -f "$FP_FILE" ]]; then
    expected="$(tr -d '[:space:]' < "$FP_FILE")"
    if [[ -n "$expected" && -n "$pub_fp" && "$pub_fp" != "$expected" ]]; then
      echo "warning: repo pub ${pub_fp} differs from ${FP_FILE} (${expected}) — commit fingerprint after rotation." >&2
    fi
  fi
fi

CONFIG_BLOCK=$(cat <<EOF

Host ${HOST_ALIAS}
  HostName ${NSFWDROID_DROPLET_HOST}
  User ${DEPLOY_USER}
  IdentityFile ${KEY}
  IdentitiesOnly yes
  StrictHostKeyChecking yes
  UserKnownHostsFile ${SSH_DIR}/known_hosts
EOF
)

if grep -q "Host ${HOST_ALIAS}" "$SSH_DIR/config" 2>/dev/null; then
  sed -i 's/StrictHostKeyChecking accept-new/StrictHostKeyChecking yes/' "$SSH_DIR/config" 2>/dev/null || true
  sed -i "/^Host ${HOST_ALIAS}\$/,/^Host /{s/^  User .*/  User ${DEPLOY_USER}/}" "$SSH_DIR/config" 2>/dev/null || true
else
  printf '%s\n' "$CONFIG_BLOCK" >> "$SSH_DIR/config"
  chmod 600 "$SSH_DIR/config"
fi

if [[ "${CLOUD_AGENT_SSH_SKIP_CONNECT_TEST:-}" == 1 ]]; then
  echo "SSH config ready (connect test skipped). Try: ./scripts/droplet-ssh.sh"
  exit 0
fi

ssh -o BatchMode=yes "${HOST_ALIAS}" "echo 'ssh ok (${DEPLOY_USER})' && hostname && test -d ${NSFWDROID_APP_DIR}"