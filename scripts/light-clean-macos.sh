#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT_NAME="${LIGHT_CLEAN_PROJECT_NAME:-ScratchPadMacOS}"
DERIVED_DATA_DIR="${HOME}/Library/Developer/Xcode/DerivedData"
REMOVE_SHARED_XCODE_CACHES=0
DRY_RUN=0

log() {
  printf '[light-clean-macos] %s\n' "$*"
}

usage() {
  cat <<'EOF'
Usage: yarn light:clean:macos [options]

Clears native macOS build caches while leaving Metro and JS temp caches alone.

Options:
  --shared-xcode  Also clear shared Xcode module/SPM caches. Slower, broader.
  --dry-run       Print what would be removed without deleting anything.
  -h, --help      Show this help.

Default cleanup:
  - clear macOS build output
  - clear this project's Xcode DerivedData

This script intentionally does not stop Metro, clear Metro/Haste caches,
run watchman, remove node_modules, or reinstall Pods.
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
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
    printf '[light-clean-macos] dry-run:'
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

cd "$ROOT_DIR"
log "Starting in $ROOT_DIR"
log "Leaving Metro and JS temp caches untouched"

clear_project_builds
clear_project_derived_data

if [[ "$REMOVE_SHARED_XCODE_CACHES" == "1" ]]; then
  clear_shared_xcode_caches
fi

log "Complete."
log "Next:"
log "  yarn start:macos"
