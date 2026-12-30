#!/usr/bin/env bash
# Finish a Cloud Agent code deploy (run via sudo only — see setup-droplet-deploy-user.sh).
set -euo pipefail

APP_DIR="${NSFWDROID_APP_DIR:-/var/www/nsfwdroid}"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run as root (e.g. sudo $0)." >&2
  exit 1
fi

if [[ ! -d "${APP_DIR}/node_modules" ]]; then
  echo "Missing ${APP_DIR}/node_modules — extract tarball first." >&2
  exit 1
fi

systemctl stop nsfwdroid || true
chown -R www-data:www-data "${APP_DIR}"
# Drop stale Next.js sitemap ISR artifacts (see src/app/sitemap.ts).
rm -rf "${APP_DIR}/.next/server/route-cache" \
  "${APP_DIR}/.next/server/app/sitemap.xml.body" \
  "${APP_DIR}/.next/server/app/sitemap.xml.meta"
# New listing columns must exist before the new server selects them.
ENV_FILE="${NSFWDROID_ENV_FILE:-/etc/nsfwdroid.env}"
runuser -u www-data -- env PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin" \
  NPM_CONFIG_CACHE=/var/www/.npm \
  bash -c "cd '${APP_DIR}' && npx --yes tsx scripts/db-migrate.ts"
COVER_SWEEP_FLAG="${APP_DIR}/deploy/.run-cover-sweep"
if [[ -f "$COVER_SWEEP_FLAG" ]]; then
  rm -f "$COVER_SWEEP_FLAG"
  COVER_SWEEP_ON_DEPLOY=1
fi
if [[ "${COVER_SWEEP_ON_DEPLOY:-0}" != "0" ]]; then
  echo "[release] cover sweep (COVER_SWEEP_ON_DEPLOY=${COVER_SWEEP_ON_DEPLOY})"
  runuser -u www-data -- env PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin" \
    NPM_CONFIG_CACHE=/var/www/.npm \
    COVER_SWEEP_DELAY_MS="${COVER_SWEEP_DELAY_MS:-200}" \
    bash -c "cd '${APP_DIR}' && set -a && source '${ENV_FILE}' && set +a && npx --yes tsx scripts/sweep-listing-cover-fallback.ts --apply"
fi
NEWSLETTER_RESEND_FLAG="${APP_DIR}/deploy/.run-newsletter-resend"
if [[ -f "$NEWSLETTER_RESEND_FLAG" ]]; then
  rm -f "$NEWSLETTER_RESEND_FLAG"
  echo "[release] one-off newsletter resend (deploy/.run-newsletter-resend)"
  runuser -u www-data -- env PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin" \
    NPM_CONFIG_CACHE=/var/www/.npm \
    bash -c "cd '${APP_DIR}' && set -a && source '${ENV_FILE}' && set +a && \
      if [[ -f deploy/newsletter-resend.opts.sh ]]; then source deploy/newsletter-resend.opts.sh; fi && \
      npx --yes tsx scripts/send-newsletter-image-test-once.ts"
fi
systemctl start nsfwdroid
sleep 3
curl -sfI http://127.0.0.1:3000/api/health | head -1
WRAPPER="${APP_DIR}/deploy/nsfwdroid-deploy-sbin-wrapper.sh"
if [[ -f "$WRAPPER" ]]; then
  for name in nsfwdroid-deploy-stop.sh nsfwdroid-deploy-prepare-tarball.sh nsfwdroid-deploy-release.sh; do
    install -m 755 "$WRAPPER" "/usr/local/sbin/${name}"
  done
fi
if [[ -x "${APP_DIR}/scripts/archive-deploy-release.sh" ]]; then
  "${APP_DIR}/scripts/archive-deploy-release.sh" --if-healthy || true
  chown -R www-data:www-data "${APP_DIR}/.release-archives" 2>/dev/null || true
fi
PUB_FILE="${APP_DIR}/deploy/cursor-cloud-agent-nsfwdroid.pub"
if [[ -f "$PUB_FILE" ]]; then
  if [[ -x /usr/local/sbin/nsfwdroid-install-agent-ssh-key.sh ]]; then
    /usr/local/sbin/nsfwdroid-install-agent-ssh-key.sh "$PUB_FILE" || echo "[release] warn: agent SSH key install failed" >&2
  elif [[ -x "${APP_DIR}/deploy/nsfwdroid-install-agent-ssh-key.sh" ]]; then
    "${APP_DIR}/deploy/nsfwdroid-install-agent-ssh-key.sh" "$PUB_FILE" || echo "[release] warn: agent SSH key install failed" >&2
  fi
fi