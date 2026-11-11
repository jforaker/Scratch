# Scratch Native

The first Swift migration milestone is a standalone macOS app: SwiftUI for the
window and sidebar, AppKit (`NSTextView`) for plain-text editing, and Foundation
for storage. It has no JavaScript runtime or third-party package dependencies.
Requires macOS 14+ and a Swift 5.10+ toolchain (Xcode 15.3+).

From the repository root:

```bash
./scripts/start-native.sh
```

The script builds, packages, signs locally, and opens
`native/.build/app/Scratch Native.app`. Quit the running app before rerunning the
script to see a changed build. For Xcode development, open `native/Package.swift`
and run the `ScratchNative` scheme.

## Try the first milestone

- On first launch, use **Import Existing Notes…** or **File → Import Copy of Existing Notes…**.
  Choose `~/Library/Application Support/ScratchPad`, the folder containing
  `index.json` and `notes/`. Import before creating a native note; an existing
  native store is never overwritten.
- Use **⌘N** to create a note. Editing autosaves on a serial background queue;
  **⌘S** retries unsaved drafts. Native undo/redo works in the editor.
- Search note content from the toolbar. The sidebar separates Scratches, Shelf,
  and Trash so imported notes remain accessible. Trash is read-only in this slice.
- Quit and reopen to verify edits persist. Quit waits for submitted saves; a
  failed save keeps the app open with the draft available for retrying or copying.
- **File → Show Native Notes in Finder** opens the spike's store.

## Data compatibility

The native spike uses `~/Library/Application Support/ScratchNativeSpike`.
The React Native app continues using `~/Library/Application Support/ScratchPad`.
Import copies the source directory and validates the copy before making it the
native store. Edits in either app do not sync to the other.

Storage retains the existing version-1 JSON index, Markdown filenames, note IDs,
millisecond timestamps, and Shelf/Trash metadata. Legacy `savedForLaterAt`
metadata is normalized to `shelvedAt` when the native index is next written.
Missing indexed files are reported and their metadata retained. A missing index
can be reconstructed from Markdown file dates without changing the source.
A corrupt or unsupported index fails visibly rather than silently discarding
collection metadata.

For an isolated run, quit the app and select a different store path:

```bash
./scripts/start-native.sh --store /tmp/scratch-native-experiment
```

The store path should belong to this app instance. Concurrent processes editing
the same store and live edits from external editors are outside this milestone.
Each file replacement is atomic; a note and its index are separate writes, so an
interrupted save can leave an older index timestamp alongside newer note text.

## Validation

```bash
swift test --package-path native
./scripts/start-native.sh --build-only
```

Tests cover copied imports, original-store isolation, legacy metadata, missing
files/indexes, corrupt or unsupported indexes, unsafe paths, ordered rapid edits
across notes, and retaining/retrying failed drafts before quit. The macOS CI job
runs these tests and builds the app bundle. The existing JavaScript test job
continues to cover the current app.

## Next migration milestones

1. Port the current editor's layout, typography, spelling controls, and shortcuts
   into `ScratchEditor`. The initial editor is a small AppKit adapter rather than
   a direct port of the React-dependent Objective-C view.
2. Bring over the existing SwiftUI/MarkdownUI preview, then Quick Open (⌘K),
   navigation history, and note grouping/ranking behavior from the TypeScript app.
3. Add Shelf/Trash actions, settings, and themes. Preferences currently remain in
   the React Native app's AsyncStorage; this spike uses system appearance and a
   fixed editor font.
4. Validate a release build, accessibility, and larger note libraries. Then decide
   the final data cutover and bundle identity, and remove React Native, Metro,
   CocoaPods, and unused platform scaffolding once feature parity is sufficient.

Keeping the two apps runnable through these milestones provides a reference for
behavior and a way to check migration results before the final cutover.
