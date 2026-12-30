#!/usr/bin/env bash
# Easiest Cloud Agent → production droplet SSH.
#
#   ./scripts/droplet-ssh.sh              # wire key + open shell
#   ./scripts/droplet-ssh.sh verify       # check secret/key only
#   ./scripts/droplet-ssh.sh run CMD...    # remote command (no TTY)
#   ./scripts/droplet-ssh.sh status       # boot init result (no SSH attempt)
#
# Requires Cursor secret CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY (see docs/cloud-agent-droplet-ssh.md).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=cloud-agent-droplet-ssh-vars.sh
source "${SCRIPT_DIR}/cloud-agent-droplet-ssh-vars.sh"

usage() {
  cat <<EOF
Usage:
  $0                 Open an interactive SSH session to the droplet
  $0 verify          Verify deploy key + SSH config (no login)
  $0 run CMD...       Run one remote command as ${NSFWDROID_DEPLOY_SSH_USER}
  $0 status           Show last auto-init status (~/.cache/nsfwdroid/droplet-ssh.status)

Host alias: ${NSFWDROID_SSH_HOST_ALIAS} (${NSFWDROID_DROPLET_HOST})
App dir:    ${NSFWDROID_APP_DIR}

First-time: set secret CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY, start a new agent, then:
  $0 verify && $0

If verify fails with permission denied, on the droplet (DO web console as root):
  sudo /usr/local/sbin/nsfwdroid-install-agent-ssh-key.sh
EOF
}

ensure_ssh() {
  "${SCRIPT_DIR}/cloud-agent-ssh-setup.sh"
}

case "${1:-shell}" in
  -h | --help | help)
    usage
    exit 0
    ;;
  verify)
    "${SCRIPT_DIR}/verify-cloud-agent-ssh-ready.sh"
    ;;
  status)
    STATUS="${HOME}/.cache/nsfwdroid/droplet-ssh.status"
    if [[ -f "$STATUS" ]]; then
      echo "droplet-ssh status: $(tr -d '\n' <"$STATUS")"
      case "$(tr -d '\n' <"$STATUS")" in
        ready) exit 0 ;;
        missing_secret)
          echo "Fix: Cursor → Environments → n0social/NSFW-Droid → CURSOR_CLOUD_AGENT_NSFWDROID_PRIVATE_KEY" >&2
          exit 1
          ;;
        key_ok_login_failed)
          echo "Fix: droplet DO console → sudo /usr/local/sbin/nsfwdroid-install-agent-ssh-key.sh" >&2
          exit 1
          ;;
        *) exit 1 ;;
      esac
    else
      echo "droplet-ssh status: (no init yet) — environment start should run scripts/cloud-agent-init.sh" >&2
      exit 1
    fi
    ;;
  run)
    shift
    [[ $# -gt 0 ]] || {
      echo "droplet-ssh: missing command after 'run'" >&2
      exit 1
    }
    ensure_ssh
    ssh -o BatchMode=yes "${NSFWDROID_SSH_HOST_ALIAS}" "$@"
    ;;
  shell | "")
    ensure_ssh
    exec ssh "${NSFWDROID_SSH_HOST_ALIAS}"
    ;;
  *)
    echo "droplet-ssh: unknown subcommand: $1 (try --help)" >&2
    exit 1
    ;;
esac