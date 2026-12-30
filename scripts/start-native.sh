#!/bin/bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
native_root="$project_root/native"
app="$native_root/.build/app/Scratch Native.app"
bundle_id="com.scratchstudios.scratch.native-spike"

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

if [[ "${1:-}" != --build-only ]]; then
  # Ask only this native bundle to quit normally. Its delegate flushes pending
  # saves and can cancel quitting if a draft cannot be written to disk.
  swift - "$bundle_id" <<'SWIFT'
import AppKit

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data(("Scratch Native: " + message + "\n").utf8))
    exit(EXIT_FAILURE)
}

let apps = NSRunningApplication.runningApplications(withBundleIdentifier: CommandLine.arguments[1])
for app in apps where !app.isTerminated {
    if !app.terminate() && !app.isTerminated {
        fail("The running app declined to quit. Save your notes and try again.")
    }
}

let deadline = ProcessInfo.processInfo.systemUptime + 15
while apps.contains(where: { !$0.isTerminated }) {
    if ProcessInfo.processInfo.systemUptime >= deadline {
        fail("The app is still running. Resolve any save error and try again.")
    }
    // Let AppKit deliver updates to NSRunningApplication during termination.
    RunLoop.current.run(until: Date(timeIntervalSinceNow: 0.1))
}
SWIFT
fi

swift build --package-path "$native_root"
bin_path="$(swift build --package-path "$native_root" --show-bin-path)"
mkdir -p "$app/Contents/MacOS"
mkdir -p "$app/Contents/Resources"
for resource_bundle in "$bin_path"/*.bundle; do
  [[ -d "$resource_bundle" ]] || continue
  ditto "$resource_bundle" "$app/Contents/Resources/$(basename "$resource_bundle")"
done
cp "$native_root/Sources/ScratchMac/AppIcon.icns" "$app/Contents/Resources/AppIcon.icns"
# Replace the executable atomically (--build-only may leave an older build open).
cp "$bin_path/ScratchNative" "$app/Contents/MacOS/ScratchNative.next"
mv -f "$app/Contents/MacOS/ScratchNative.next" "$app/Contents/MacOS/ScratchNative"
cat > "$app/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key><string>ScratchNative</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundleIconName</key><string>AppIcon</string>
  <key>CFBundleIdentifier</key><string>$bundle_id</string>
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
  echo "Opening the rebuilt Scratch Native app."
  open "$app" --args "$@"
fi
