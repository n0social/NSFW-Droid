#!/usr/bin/env bash
# Stop the app before tarball extract (PGlite must not keep catalog files open).
set -euo pipefail

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run as root (e.g. sudo $0)." >&2
  exit 1
fi

APP_DIR="${NSFWDROID_APP_DIR:-/var/www/nsfwdroid}"
if [[ -x "${APP_DIR}/scripts/archive-deploy-release.sh" ]]; then
  "${APP_DIR}/scripts/archive-deploy-release.sh" --if-healthy --label pre-replace || true
fi

systemctl stop nsfwdroid || true
