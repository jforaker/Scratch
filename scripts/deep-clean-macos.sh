#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT_NAME="${DEEP_CLEAN_PROJECT_NAME:-ScratchPadMacOS}"
PORT="${DEEP_CLEAN_PORT:-8087}"
DERIVED_DATA_DIR="${HOME}/Library/Developer/Xcode/DerivedData"
REMOVE_DEPS=0
REMOVE_SHARED_XCODE_CACHES=0
DRY_RUN=0

log() {
  printf '[deep-clean-macos] %s\n' "$*"
}

usage() {
  cat <<'EOF'
Usage: yarn deep:clean:macos [options]

Clears caches that commonly keep React Native macOS native changes stale.

Options:
  --deps          Also remove node_modules and macOS Pods, then reinstall.
  --shared-xcode  Also clear shared Xcode module/SPM caches. Slower, broader.
  --dry-run       Print what would be removed without deleting anything.
  -h, --help      Show this help.

Default cleanup is project-focused:
  - stop this app's Metro/run-macos/app processes
  - clear Metro/Haste temp caches
  - clear macOS build output
  - clear this project's Xcode DerivedData
  - clear this project's SwiftPM checkout/build state inside DerivedData
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --deps)
      REMOVE_DEPS=1
      ;;
    --shared-xcode)
      REMOVE_SHARED_XCODE_CACHES=1
      ;;
    --dry-run)
      DRY_RUN=1
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      log "Unknown option: $1"
      usage
      exit 2
      ;;
  esac
  shift
done

run() {
  if [[ "$DRY_RUN" == "1" ]]; then
    printf '[deep-clean-macos] dry-run:'
    printf ' %q' "$@"
    printf '\n'
    return 0
  fi

  "$@"
}

remove_path() {
  local path="$1"

  if [[ -e "$path" || -L "$path" ]]; then
    log "Removing $path"
    run rm -rf "$path"
  fi
}

remove_glob() {
  local pattern="$1"
  local dir="${pattern%/*}"
  local name="${pattern##*/}"
  local matched=0

  while IFS= read -r -d '' path; do
    matched=1
    remove_path "$path"
  done < <(find "$dir" -maxdepth 1 -name "$name" -print0 2>/dev/null || true)

  if [[ "$matched" == "0" ]]; then
    log "No matches for $pattern"
  fi
}

stop_processes() {
  log "Stopping project app, Metro, and run-macos processes"
  run pkill -f "${PROJECT_NAME}" || true
  run pkill -f "${ROOT_DIR}/.*react-native start --port ${PORT}" || true
  run pkill -f "${ROOT_DIR}/.*react-native run-macos.*--port ${PORT}" || true
  run pkill -f "${ROOT_DIR}/.*cli.js start --port ${PORT}" || true
  run pkill -f "${ROOT_DIR}/.*cli.js run-macos.*--port ${PORT}" || true
}

clear_metro_caches() {
  local tmp_dir="${TMPDIR:-/tmp}"

  log "Clearing Metro, Haste, and React Native temp caches"
  if command -v watchman >/dev/null 2>&1; then
    run watchman watch-del "$ROOT_DIR" >/dev/null 2>&1 || true
  fi

  remove_glob "${tmp_dir%/}/metro-*"
  remove_glob "${tmp_dir%/}/haste-map-*"
  remove_glob "${tmp_dir%/}/react-native-packager-cache-*"
}

clear_project_builds() {
  log "Clearing local macOS build output"
  remove_path "$ROOT_DIR/macos/build"
}

clear_project_derived_data() {
  log "Clearing Xcode DerivedData for ${PROJECT_NAME}"
  remove_glob "$DERIVED_DATA_DIR/${PROJECT_NAME}-*"
}

clear_shared_xcode_caches() {
  log "Clearing shared Xcode module and SwiftPM caches"
  remove_path "$DERIVED_DATA_DIR/ModuleCache.noindex"
  remove_path "$DERIVED_DATA_DIR/SDKStatCaches.noindex"
  remove_path "${HOME}/Library/Caches/org.swift.swiftpm"
  remove_path "${HOME}/Library/org.swift.swiftpm"
}

reinstall_deps() {
  log "Removing and reinstalling JS dependencies"
  remove_path "$ROOT_DIR/node_modules"
  run yarn install --frozen-lockfile --non-interactive --check-files --network-timeout 600000

  if [[ -d "$ROOT_DIR/macos" ]] && command -v pod >/dev/null 2>&1; then
    log "Reinstalling macOS Pods"
    (
      cd "$ROOT_DIR/macos"
      remove_path "$ROOT_DIR/macos/Pods"
      run pod install
    )
  elif [[ -d "$ROOT_DIR/macos" ]]; then
    log "Skipping pod install because pod is not on PATH"
  fi
}

cd "$ROOT_DIR"
log "Starting in $ROOT_DIR"

stop_processes
clear_metro_caches
clear_project_builds
clear_project_derived_data

if [[ "$REMOVE_SHARED_XCODE_CACHES" == "1" ]]; then
  clear_shared_xcode_caches
fi

if [[ "$REMOVE_DEPS" == "1" ]]; then
  reinstall_deps
fi

log "Complete."
log "Next:"
log "  1) yarn start:metro"
log "  2) yarn start:macos"
