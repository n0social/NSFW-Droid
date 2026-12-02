#!/usr/bin/env bash
# Archive a lightweight release snapshot (src + .next + lockfile) after healthy deploy.
# Usage (on droplet, as root):
#   ./scripts/archive-deploy-release.sh              # archive now if .next exists
#   ./scripts/archive-deploy-release.sh --if-healthy # archive only when /api/health is ok
#   ./scripts/archive-deploy-release.sh --if-healthy --label pre-replace
set -euo pipefail

APP_DIR="${NSFWDROID_APP_DIR:-/var/www/nsfwdroid}"
RELEASE_DIR="${NSFWDROID_RELEASE_DIR:-/var/backups/nsfwdroid/releases}"
RETAIN="${DEPLOY_RETAIN_RELEASES:-3}"
ENV_FILE="${NSFWDROID_ENV_FILE:-/etc/nsfwdroid.env}"
HEALTH_URL="${NSFWDROID_HEALTH_URL:-http://127.0.0.1:3000/api/health}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_FILE="${NSFWDROID_RELEASE_ARCHIVE_LOG:-/var/log/nsfwdroid-release-archive.log}"

# shellcheck disable=SC1091
. "$SCRIPT_DIR/ops-health-probe.sh"

log() {
  echo "[$(date -Is)] [archive-deploy-release] $*" | tee -a "$LOG_FILE"
}

IF_HEALTHY=0
LABEL=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --if-healthy) IF_HEALTHY=1; shift ;;
    --label) LABEL="${2:-}"; shift 2 ;;
    -h | --help)
      echo "Usage: $0 [--if-healthy] [--label NAME]"
      exit 0
      ;;
    *) echo "Unknown arg: $1" >&2; exit 2 ;;
  esac
done

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
  RETAIN="${DEPLOY_RETAIN_RELEASES:-$RETAIN}"
fi

health_ok_now() {
  if ! health_fetch "$HEALTH_URL"; then
    health_probe_analyze "" "0"
    return 1
  fi
  health_probe_analyze "$HEALTH_FETCH_BODY" "$HEALTH_FETCH_CODE"
  health_probe_ok
}

if [[ "$IF_HEALTHY" -eq 1 ]]; then
  if ! health_ok_now; then
    log "skip archive: health not ok with --if-healthy"
    exit 0
  fi
fi

if [[ ! -d "$APP_DIR/.next" ]] || [[ ! -f "$APP_DIR/package-lock.json" ]]; then
  log "skip archive: missing .next or package-lock.json"
  exit 0
fi

COMMIT="$(tr -d '[:space:]' <"$APP_DIR/.deploy-commit" 2>/dev/null || echo unknown)"
SHORT="${COMMIT:0:12}"
if [[ -z "$SHORT" || "$SHORT" == "unknown" ]]; then
  SHORT="unknown"
fi

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
SUFFIX=""
if [[ -n "$LABEL" ]]; then
  SUFFIX="_${LABEL}"
fi
BASENAME="${SHORT}_${STAMP}${SUFFIX}"
OUT="$RELEASE_DIR/${BASENAME}.tar.gz"
MANIFEST="$RELEASE_DIR/${BASENAME}.manifest"

mkdir -p "$RELEASE_DIR"

log "writing $OUT"
tar -czf "$OUT" \
  -C "$APP_DIR" \
  src .next package.json package-lock.json .deploy-commit .deploy-sha

{
  echo "created_utc=$(date -u -Is)"
  echo "commit=$COMMIT"
  echo "tarball=$(basename "$OUT")"
  echo "label=${LABEL:-}"
  echo "health_url=$HEALTH_URL"
  echo "includes=src,.next,package.json,package-lock.json,deploy-commit-marker,deploy-sha-marker"
} >"$MANIFEST"

ln -sfn "$(basename "$OUT")" "$RELEASE_DIR/latest.tar.gz"
printf '%s %s %s\n' "$(date -u +%s)" "$COMMIT" "$(basename "$OUT")" >>"$RELEASE_DIR/index.log"

mapfile -t OLD < <(ls -1t "$RELEASE_DIR"/*.tar.gz 2>/dev/null || true)
count=0
for f in "${OLD[@]}"; do
  count=$((count + 1))
  if [[ "$count" -le "$RETAIN" ]]; then
    continue
  fi
  base="$(basename "${f%.tar.gz}")"
  log "prune old release $base"
  rm -f "$RELEASE_DIR/${base}.tar.gz" "$RELEASE_DIR/${base}.manifest"
done

size_human="$(du -h "$OUT" | awk '{print $1}')"
log "archived commit=$SHORT size=$size_human retain=$RETAIN"