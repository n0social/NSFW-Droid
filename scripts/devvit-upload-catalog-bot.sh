#!/usr/bin/env bash
# Upload devvit/nsfwdroid-catalog-bot using a stored CLI token (no interactive login).
#
# One-time: run `npx devvit login` anywhere, then copy ~/.devvit/token contents
# into a secret (GitHub Actions secret, or droplet env DEVVIT_TOKEN — never commit).
#
# Usage:
#   DEVVIT_TOKEN="$(cat ~/.devvit/token)" ./scripts/devvit-upload-catalog-bot.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP_DIR="$ROOT/devvit/nsfwdroid-catalog-bot"

if [[ -z "${DEVVIT_TOKEN:-}" ]]; then
  echo "Missing DEVVIT_TOKEN (full contents of ~/.devvit/token after devvit login)." >&2
  exit 1
fi

mkdir -p "${HOME}/.devvit"
printf '%s' "$DEVVIT_TOKEN" > "${HOME}/.devvit/token"

cd "$APP_DIR"
npm ci --legacy-peer-deps 2>/dev/null || npm install --legacy-peer-deps
npm run build
npx devvit upload

echo "Devvit upload finished."