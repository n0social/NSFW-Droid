#!/usr/bin/env bash
# Stable /usr/local/sbin entrypoints delegate to deploy/*.sh in the live app tree.
set -euo pipefail

APP_DIR="${NSFWDROID_APP_DIR:-/var/www/nsfwdroid}"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run as root (e.g. sudo $0)." >&2
  exit 1
fi

name="$(basename "$0")"
target="${APP_DIR}/deploy/${name}"

if [[ ! -f "$target" ]]; then
  echo "Missing ${target} — deploy the app tree first." >&2
  exit 1
fi

if [[ -x "$target" ]]; then
  exec "$target" "$@"
fi

exec bash "$target" "$@"