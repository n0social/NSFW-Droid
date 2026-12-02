#!/usr/bin/env bash
# Restore a previous lightweight release archive (src + .next + lockfile).
#
# Usage (on droplet, as root):
#   ./scripts/rollback-deploy-release.sh previous
#   ./scripts/rollback-deploy-release.sh <commit-prefix|tarball-basename>
#   ./scripts/rollback-deploy-release.sh previous --ingest
#   ./scripts/rollback-deploy-release.sh previous --dry-run
set -euo pipefail

APP_DIR="${NSFWDROID_APP_DIR:-/var/www/nsfwdroid}"
RELEASE_DIR="${NSFWDROID_RELEASE_DIR:-/var/backups/nsfwdroid/releases}"
SERVICE="${NSFWDROID_SERVICE:-nsfwdroid}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_FILE="${NSFWDROID_ROLLBACK_LOG:-/var/log/nsfwdroid-rollback.log}"
ENV_FILE="${NSFWDROID_ENV_FILE:-/etc/nsfwdroid.env}"
HEALTH_URL="${NSFWDROID_HEALTH_URL:-http://127.0.0.1:3000/api/health}"

log() { echo "[$(date -Is)] [rollback-deploy-release] $*" | tee -a "$LOG_FILE"; }

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run as root on the droplet." >&2
  exit 1
fi

# shellcheck disable=SC1091
source "$SCRIPT_DIR/ops-health-probe.sh"

TARGET="${1:-}"
shift || true
RUN_INGEST=0
DRY_RUN=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --ingest) RUN_INGEST=1; shift ;;
    --dry-run) DRY_RUN=1; shift ;;
    *) echo "Unknown arg: $1" >&2; exit 2 ;;
  esac
done

if [[ -z "$TARGET" ]]; then
  echo "Usage: $0 <previous|commit-prefix|tarball-name> [--ingest] [--dry-run]" >&2
  exit 2
fi

if [[ ! -d "$RELEASE_DIR" ]]; then
  log "no release dir $RELEASE_DIR — nothing to restore"
  exit 1
fi

current="$(tr -d '[:space:]' <"$APP_DIR/.deploy-commit" 2>/dev/null || echo "")"

resolve_tarball() {
  local pick="$1"
  if [[ -f "$pick" ]]; then printf '%s\n' "$pick"; return 0; fi
  if [[ -f "$RELEASE_DIR/$pick" ]]; then printf '%s\n' "$RELEASE_DIR/$pick"; return 0; fi
  if [[ -f "$RELEASE_DIR/${pick}.tar.gz" ]]; then printf '%s\n' "$RELEASE_DIR/${pick}.tar.gz"; return 0; fi
  local t
  shopt -s nullglob
  local matches=("$RELEASE_DIR/${pick}"*.tar.gz)
  shopt -u nullglob
  if [[ ${#matches[@]} -eq 1 ]]; then
    printf '%s\n' "${matches[0]}"
    return 0
  fi
  if [[ ${#matches[@]} -gt 1 ]]; then
    printf '%s\n' "${matches[0]}"
    log "multiple matches for $pick; using $(basename "${matches[0]}")"
    return 0
  fi
  return 1
}

pick_previous_tarball() {
  mapfile -t archives < <(ls -1t "$RELEASE_DIR"/*.tar.gz 2>/dev/null || true)
  if [[ ${#archives[@]} -eq 0 ]]; then return 1; fi
  local t chosen="" base commit_in
  for t in "${archives[@]}"; do
    base="$(basename "$t")"
    commit_in="${base%%_*}"
    if [[ -n "$current" && "$current" == "$commit_in"* ]]; then
      continue
    fi
    chosen="$t"
    break
  done
  if [[ -z "$chosen" && ${#archives[@]} -ge 2 ]]; then
    chosen="${archives[1]}"
  elif [[ -z "$chosen" && ${#archives[@]} -eq 1 ]]; then
    chosen="${archives[0]}"
    log "only one archive; rolling back to it anyway"
  fi
  [[ -n "$chosen" ]] || return 1
  printf '%s\n' "$chosen"
}

TARBALL=""
if [[ "$TARGET" == "previous" ]]; then
  TARBALL="$(pick_previous_tarball)" || {
    log "no previous release archive found"
    exit 1
  }
else
  TARBALL="$(resolve_tarball "$TARGET")" || {
    log "no archive matching $TARGET"
    exit 1
  }
fi

COMMIT_LABEL="$(basename "$TARBALL" .tar.gz)"
log "selected $TARBALL (current=$current)"

if [[ "$DRY_RUN" -eq 1 ]]; then
  log "dry-run: would restore $TARBALL"
  exit 0
fi

WEEKLY_LOCK="$APP_DIR/data/.weekly-maintenance.lock"
CATALOG_LOCK="$APP_DIR/data/.catalog-maintenance.lock"
if [[ -f "$WEEKLY_LOCK" ]]; then
  log "abort: weekly maintenance lock"
  exit 1
fi
if [[ -f "$CATALOG_LOCK" ]]; then
  lock_pid="$(head -1 "$CATALOG_LOCK" 2>/dev/null || true)"
  if [[ -n "$lock_pid" ]] && kill -0 "$lock_pid" 2>/dev/null; then
    log "abort: catalog maintenance in progress"
    exit 1
  fi
fi

restore_inner() {
  set -euo pipefail
  cd "$APP_DIR"
  log "extracting $(basename "$TARBALL")"
  tar -xzf "$TARBALL" -C "$APP_DIR"
  log "npm ci --omit=dev"
  npm ci --omit=dev
  log "db-migrate"
  runuser -u www-data -- env PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin" \
    NPM_CONFIG_CACHE="${NPM_CONFIG_CACHE:-/var/www/.npm}" \
    bash -c "cd '$APP_DIR' && npx --yes tsx scripts/db-migrate.ts"
}

log "stopping $SERVICE and restoring release"
systemctl stop "$SERVICE" || true
restore_inner
chown -R www-data:www-data "$APP_DIR"
rm -rf "$APP_DIR/.next/server/route-cache" \
  "$APP_DIR/.next/server/app/sitemap.xml.body" \
  "$APP_DIR/.next/server/app/sitemap.xml.meta"
systemctl start "$SERVICE"
sleep 3

if health_fetch "$HEALTH_URL"; then
  health_probe_analyze "$HEALTH_FETCH_BODY" "$HEALTH_FETCH_CODE"
  if health_probe_ok; then
    log "rollback health ok"
  else
    summary="$(health_probe_summary)"
    log "rollback health not ok: $summary"
    exit 1
  fi
else
  log "rollback health fetch failed"
  exit 1
fi

if [[ "$RUN_INGEST" -eq 1 && -x "$APP_DIR/scripts/catalog-maintenance.sh" ]]; then
  log "running catalog ingest after rollback"
  "$APP_DIR/scripts/catalog-maintenance.sh" -- "$APP_DIR/scripts/catalog-ingest-cron.sh"
fi

log "rollback complete → $COMMIT_LABEL"