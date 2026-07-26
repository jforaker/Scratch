#!/usr/bin/env bash
set -euo pipefail

APP_NAME="${1:-ScratchPadMacOS}"

if ! pgrep -x "$APP_NAME" >/dev/null 2>&1; then
  exit 0
fi

# AppleScript quit can fail with -128 when the app blocks or ignores quit.
osascript -e "tell application \"$APP_NAME\" to quit saving no" >/dev/null 2>&1 || true

for _ in {1..20}; do
  if ! pgrep -x "$APP_NAME" >/dev/null 2>&1; then
    exit 0
  fi

  sleep 0.25
done

pkill -x "$APP_NAME" >/dev/null 2>&1 || true

for _ in {1..20}; do
  if ! pgrep -x "$APP_NAME" >/dev/null 2>&1; then
    exit 0
  fi

  sleep 0.25
done

pkill -9 -x "$APP_NAME" >/dev/null 2>&1 || true

if pgrep -x "$APP_NAME" >/dev/null 2>&1; then
  echo "$APP_NAME did not exit within 10 seconds." >&2
  exit 1
fi
