# Scratch

Scratch is a macOS plain-text scratchpad built with SwiftUI and AppKit. Notes autosave as Markdown files, organize by date, and can be pinned to the Shelf. Use **⌘K** to jump to a note and **⇧⌘P** to preview Markdown.

The Swift app replaces the React Native project, including its iOS and Android targets.

## Build and run

Requires macOS 14 or later and Xcode 15.3 or later with Swift 5.10 or later.

```sh
./scripts/start-native.sh
```

The launcher builds, signs, and opens `native/.build/app/Scratch Native.app`. It asks a running instance to quit normally so pending saves can finish. To build without launching, pass `--build-only`. To develop in Xcode, open `native/Package.swift` and run the `ScratchNative` scheme.

```sh
swift test --package-path native
```

## Notes and preferences

Existing Scratch Native installations continue using `~/Library/Application Support/ScratchNativeSpike` and their current preferences. To bring over notes from `~/Library/Application Support/ScratchPad`, use **File → Import Copy of Existing Notes…**. The import preserves the source and keeps the current version of any note already in your library.

For a separate library, run `./scripts/start-native.sh --store /absolute/path`.

See [the app guide](native/README.md) for shortcuts and [the architecture notes](docs/architecture.md) for implementation details.
