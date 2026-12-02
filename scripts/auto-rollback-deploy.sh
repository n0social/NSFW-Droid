#!/usr/bin/env bash
# Sustained-outage rollback: restore previous release archive and refresh catalog.
# Invoked from ensure-nsfwdroid.sh when AUTO_ROLLBACK=1 and outage exceeds threshold.
set -euo pipefail

APP_DIR="${NSFWDROID_APP_DIR:-/var/www/nsfwdroid}"
ENV_FILE="${NSFWDROID_ENV_FILE:-/etc/nsfwdroid.env}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUTAGE_FILE="${NSFWDROID_OUTAGE_SINCE_FILE:-$APP_DIR/data/.watchdog-outage-since}"
ATTEMPT_FILE="${NSFWDROID_AUTO_ROLLBACK_ATTEMPT_FILE:-$APP_DIR/data/.auto-rollback-attempt}"
LOG_FILE="${NSFWDROID_AUTO_ROLLBACK_LOG:-/var/log/nsfwdroid-auto-rollback.log}"

log() { echo "[$(date -Is)] [auto-rollback-deploy] $*" | tee -a "$LOG_FILE"; }

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run as root." >&2
  exit 1
fi

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

AUTO_ROLLBACK="${AUTO_ROLLBACK:-0}"
AUTO_ROLLBACK_AFTER_HOURS="${AUTO_ROLLBACK_AFTER_HOURS:-24}"

if [[ "$AUTO_ROLLBACK" != "1" ]]; then
  exit 0
fi

if [[ ! -f "$OUTAGE_FILE" ]]; then
  exit 0
fi

since="$(tr -d '[:space:]' <"$OUTAGE_FILE")"
since_epoch="$(date -d "$since" +%s 2>/dev/null || echo 0)"
now_epoch="$(date +%s)"
if [[ "$since_epoch" -le 0 ]]; then
  log "invalid outage timestamp in $OUTAGE_FILE"
  exit 0
fi
hours=$(( (now_epoch - since_epoch) / 3600 ))
if [[ "$hours" -lt "$AUTO_ROLLBACK_AFTER_HOURS" ]]; then
  exit 0
fi

if [[ -f "$ATTEMPT_FILE" ]]; then
  attempt_since="$(head -1 "$ATTEMPT_FILE" 2>/dev/null || true)"
  if [[ "$attempt_since" == "$since" ]]; then
    log "auto-rollback already attempted for outage since $since"
    exit 0
  fi
fi

WEEKLY_LOCK="$APP_DIR/data/.weekly-maintenance.lock"
CATALOG_LOCK="$APP_DIR/data/.catalog-maintenance.lock"
if [[ -f "$WEEKLY_LOCK" ]]; then
  log "skip: weekly maintenance lock"
  exit 0
fi

mkdir -p "$(dirname "$ATTEMPT_FILE")"
printf '%s\n' "$since" >"$ATTEMPT_FILE"

detail="Outage since $since (${hours}h). Threshold ${AUTO_ROLLBACK_AFTER_HOURS}h."
log "starting auto-rollback ($detail)"

if ! "$SCRIPT_DIR/rollback-deploy-release.sh" previous --ingest; then
  "$SCRIPT_DIR/alert-email.sh" --key "auto-rollback-failed" \
    --subject "NSFW Droid: auto-rollback failed" \
    --body "$detail

rollback-deploy-release.sh previous --ingest failed.
See $LOG_FILE and ${NSFWDROID_ROLLBACK_LOG:-/var/log/nsfwdroid-rollback.log}."
  exit 1
fi

rm -f "$OUTAGE_FILE"
"$SCRIPT_DIR/alert-email.sh" --key "auto-rollback-ok" \
  --subject "NSFW Droid: auto-rollback completed" \
  --body "$detail

Restored previous release archive and ran catalog ingest.
Verify: https://www.nsfwdroid.com/api/health"

log "auto-rollback succeeded"