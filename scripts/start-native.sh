#!/bin/bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
native_root="$project_root/native"
app="$native_root/.build/app/Scratch Native.app"

if [[ $# -gt 0 ]]; then
  case "$1" in
    --build-only)
      [[ $# -eq 1 ]] || { echo "Usage: $0 [--build-only | --store /absolute/path]" >&2; exit 2; }
      ;;
    --store)
      [[ $# -eq 2 && "$2" == /* ]] || { echo "Usage: $0 --store /absolute/path" >&2; exit 2; }
      ;;
    *) echo "Usage: $0 [--build-only | --store /absolute/path]" >&2; exit 2 ;;
  esac
fi

swift build --package-path "$native_root"
bin_path="$(swift build --package-path "$native_root" --show-bin-path)"
mkdir -p "$app/Contents/MacOS"
mkdir -p "$app/Contents/Resources"
for resource_bundle in "$bin_path"/*.bundle; do
  [[ -d "$resource_bundle" ]] || continue
  ditto "$resource_bundle" "$app/Contents/Resources/$(basename "$resource_bundle")"
done
# Replace the executable atomically, including when an older build is still open.
cp "$bin_path/ScratchNative" "$app/Contents/MacOS/ScratchNative.next"
mv -f "$app/Contents/MacOS/ScratchNative.next" "$app/Contents/MacOS/ScratchNative"
cat > "$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key><string>ScratchNative</string>
  <key>CFBundleIdentifier</key><string>com.scratchstudios.scratch.native-spike</string>
  <key>CFBundleName</key><string>Scratch Native</string>
  <key>CFBundleDisplayName</key><string>Scratch Native</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>0.1.0</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>LSMinimumSystemVersion</key><string>14.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSPrincipalClass</key><string>NSApplication</string>
</dict>
</plist>
PLIST

# Ad-hoc signing is sufficient for running this local development bundle.
codesign --force --sign - "$app"
if [[ "${1:-}" == --build-only ]]; then
  echo "Built: $app"
else
  echo "Opening Scratch Native. Quit an existing instance first to use the new build or a different --store."
  open "$app" --args "$@"
fi
