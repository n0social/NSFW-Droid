#!/usr/bin/env bash
# Replace/create the current rollback snapshot from the live healthy app (droplet, root).
# Usage: ./scripts/seed-deploy-release-archive.sh
set -euo pipefail

APP_DIR="${NSFWDROID_APP_DIR:-/var/www/nsfwdroid}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run as root on the droplet." >&2
  exit 1
fi

cd "$APP_DIR"
ARCHIVE="$SCRIPT_DIR/archive-deploy-release.sh"
if [[ ! -x "$ARCHIVE" ]]; then
  echo "Missing $ARCHIVE" >&2
  exit 1
fi

RELEASE_DIR="${NSFWDROID_RELEASE_DIR:-$APP_DIR/.release-archives}"
mkdir -p "$RELEASE_DIR"
chown www-data:www-data "$RELEASE_DIR"
chmod 2770 "$RELEASE_DIR" || true

rm -f "$RELEASE_DIR"/*.tar.gz "$RELEASE_DIR"/*.manifest "$RELEASE_DIR"/index.log "$RELEASE_DIR"/latest.tar.gz 2>/dev/null || true

"$ARCHIVE" --if-healthy
chown -R www-data:www-data "$RELEASE_DIR"

echo "Seeded rollback snapshot:"
ls -la "$RELEASE_DIR"