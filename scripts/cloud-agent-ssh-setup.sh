#!/usr/bin/env bash
# Wire Cloud Agent VM → production droplet SSH.
# Key: ~/.ssh/cursor-cloud-agent-nsfwdroid (see scripts/cloud-agent-ssh-keygen.sh).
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

SSH_ENV_VAR=""
for var in \
  CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY \
  NSFWDROID_DEPLOY_SSH_PRIVATE_KEY \
  SSH_PRIVATE_KEY; do
  if [[ -n "${!var:-}" ]]; then
    SSH_ENV_VAR="$var"
    umask 177
    printf '%s\n' "${!var}" > "$KEY"
    chmod 600 "$KEY"
    break
  fi
done

PUB_FILE="${REPO_ROOT}/deploy/cursor-cloud-agent-nsfwdroid.pub"
if [[ -f "$KEY" && -f "$PUB_FILE" ]]; then
  key_fp="$(ssh-keygen -y -f "$KEY" 2>/dev/null | ssh-keygen -lf - 2>/dev/null | awk '{print $2}')" || true
  pub_fp="$(ssh-keygen -lf "$PUB_FILE" 2>/dev/null | awk '{print $2}')" || true
  if [[ -n "$key_fp" && -n "$pub_fp" && "$key_fp" != "$pub_fp" ]]; then
    echo "warning: private key fingerprint ${key_fp} does not match ${PUB_FILE} (${pub_fp})." >&2
    echo "  Set CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY to the matching private key, or align the droplet with this checkout." >&2
  fi
  main_pub="$(git -C "$REPO_ROOT" show origin/main:deploy/cursor-cloud-agent-nsfwdroid.pub 2>/dev/null || true)"
  if [[ -n "$main_pub" && -n "$key_fp" ]]; then
    main_fp="$(printf '%s\n' "$main_pub" | ssh-keygen -lf - 2>/dev/null | awk '{print $2}')" || true
    if [[ -n "$main_fp" && "$main_fp" != "$key_fp" ]]; then
      echo "note: droplet install from origin/main expects key fingerprint ${main_fp}; this VM offers ${key_fp}." >&2
      echo "  git pull main on droplet + install-droplet-cloud-agent-ssh-key.sh only helps if the private key matches main." >&2
    fi
  fi
fi

if [[ ! -f "$KEY" ]]; then
  echo "No key at $KEY. Run: ./scripts/cloud-agent-ssh-keygen.sh" >&2
  echo "Or set CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY in environment secrets." >&2
  exit 1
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

ssh -o BatchMode=yes "${HOST_ALIAS}" "echo 'ssh ok (${DEPLOY_USER})' && hostname && test -d ${NSFWDROID_APP_DIR}"
