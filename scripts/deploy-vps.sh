#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/alkhidmah}"
SERVICE="${SERVICE:-alkhidmah}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3000}"

cd "$APP_DIR"

echo "==> Pulling latest code"
git pull --ff-only

echo "==> Installing dependencies"
npm install --no-fund

echo "==> Applying database migrations"
npm run db:deploy

echo "==> Building production app"
npm run build

echo "==> Restarting ${SERVICE}"
sudo systemctl restart "$SERVICE"
sudo systemctl --no-pager --full status "$SERVICE"

echo "==> Health check"
for attempt in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
  if curl -fsS -o /dev/null "$HEALTH_URL" 2>/dev/null; then
    echo "App is responding at ${HEALTH_URL}"
    exit 0
  fi
  echo "Waiting for app to start (${attempt}/15)..."
  sleep 2
done

echo "App did not respond at ${HEALTH_URL}"
sudo systemctl --no-pager --full status "$SERVICE" || true
exit 1
