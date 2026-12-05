#!/usr/bin/env bash
# Pre-flight: agent VM has deploy key matching deploy/cursor-cloud-agent-nsfwdroid.pub
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
KEY="${HOME}/.ssh/cursor-cloud-agent-nsfwdroid"
PUB="${REPO_ROOT}/deploy/cursor-cloud-agent-nsfwdroid.pub"
FP_FILE="${REPO_ROOT}/deploy/cursor-cloud-agent-nsfwdroid.fingerprint"

fail() {
  echo "verify-cloud-agent-ssh: $*" >&2
  exit 1
}

[[ -f "$PUB" ]] || fail "missing $PUB"

expected_fp=""
if [[ -f "$FP_FILE" ]]; then
  expected_fp="$(tr -d '[:space:]' < "$FP_FILE")"
fi
pub_fp="$(ssh-keygen -lf "$PUB" | awk '{print $2}')"
[[ -n "$pub_fp" ]] || fail "cannot read fingerprint of $PUB"
if [[ -n "$expected_fp" && "$pub_fp" != "$expected_fp" ]]; then
  fail "repo pub fingerprint $pub_fp does not match $FP_FILE ($expected_fp)"
fi

if [[ -n "${CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY:-}" ]]; then
  umask 177
  printf '%s\n' "$CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY" > "$KEY"
  chmod 600 "$KEY"
elif [[ ! -f "$KEY" ]]; then
  fail "no private key — set CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY (see docs/cloud-agent-droplet-ssh.md)"
fi

if [[ -n "${CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY:-}" ]]; then
  secret_len="${#CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY}"
  if [[ "$secret_len" -lt 200 ]]; then
    fail "CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY looks truncated (${secret_len} chars). Paste the full multiline private key file, not a doc example with \"…\" placeholders."
  fi
fi
if grep -q $'…' "$KEY" 2>/dev/null; then
  fail "private key contains literal \"…\" — paste the real key from ~/.ssh/cursor-cloud-agent-nsfwdroid after keygen, not an abbreviated example"
fi

key_fp="$(ssh-keygen -y -f "$KEY" 2>/dev/null | ssh-keygen -lf - | awk '{print $2}')" || fail "invalid private key at $KEY"
if [[ "$key_fp" != "$pub_fp" ]]; then
  fail "private key ($key_fp) does not match public ($pub_fp) — fix Cursor environment secret or rotate keys"
fi

echo "ok: deploy SSH key fingerprint ${key_fp}"
if [[ -f "${SCRIPT_DIR}/cloud-agent-ssh-setup.sh" ]]; then
  "${SCRIPT_DIR}/cloud-agent-ssh-setup.sh"
fi