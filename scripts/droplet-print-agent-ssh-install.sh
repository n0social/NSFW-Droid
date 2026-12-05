#!/usr/bin/env bash
# Print the authorized_keys line from the committed .pub (for root on droplet when git is absent).
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
"${SCRIPT_DIR}/cloud-agent-authorized-keys-line.sh" "${REPO_ROOT}/deploy/cursor-cloud-agent-nsfwdroid.pub"
ssh-keygen -lf "${REPO_ROOT}/deploy/cursor-cloud-agent-nsfwdroid.pub"
[[ -f "${REPO_ROOT}/deploy/cursor-cloud-agent-nsfwdroid.fingerprint" ]] && echo "expected: $(tr -d '[:space:]' < "${REPO_ROOT}/deploy/cursor-cloud-agent-nsfwdroid.fingerprint")"