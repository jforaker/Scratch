# Scratch Native

Scratch uses SwiftUI for the window and sidebar, AppKit (`NSTextView`) for
plain-text editing, and Foundation for storage. Swift Package Manager resolves
MarkdownUI 2.4.1 for the Markdown preview.
Requires macOS 14+ and a Swift 5.10+ toolchain (Xcode 15.3+).

From the repository root:

```bash
./scripts/start-native.sh
```

The script builds, packages, signs locally, and opens
`native/.build/app/Scratch Native.app`. A normal launch first asks any running
native instance to quit and waits for pending saves before rebuilding. If quitting
is cancelled or takes more than 15 seconds, the script stops without force-killing
the app. `--build-only` leaves a running app open. For Xcode development, open `native/Package.swift`
and run the `ScratchNative` scheme.

## Scratch’s native interface

Scratch uses a custom window layout:

- Flat 60-point toolbar, centered Text/Preview control, compact navigation,
  Quick Open field, and Settings gear, below the native macOS title bar.
- A collapsible 300-point sidebar with New Scratch, 32-point date/title rows,
  quiet section rules and count badges, four Shelf previews, and Library links.
- Date and Shelf headings and Archive/Forgotten/Trash links open a full Library
  screen with its own filter. Opening a note, Back/Forward, and Escape preserve
  navigation context. Actions remain available through note context menus.
- Metadata, copy/spelling/font controls above the writing surface, 48-point
  content insets, and a quiet 32-point status rail below it.

Native text editing, undo, menus, settings, and window controls remain AppKit/
SwiftUI. Note storage is unchanged. The app’s minimum window size is 900 × 500.

## Settings and appearance

Open **Scratch Native → Settings…** with **⌘,**. Choose **System**, **Paper**, or
**Night**, then **Survey Blue**, **Cyanotype**, **Kelp**, **Phosphor**, or **Slate**.
Settings apply live to both windows, the editor's background/cursor/selection,
Markdown/code blocks, and Quick Open. System follows macOS appearance; returning
to System clears the app's appearance override.

Font, size, reading width, and spelling controls are also available in Settings;
the toolbar and Editor menu share the same preferences. Theme and personality
persist in UserDefaults.
Design colors are vendored from small-currents-design v1.7.1's Swift export and
Scratch's existing personality surfaces.

## Try the native app

- On first launch, use **Import Existing Notes…** or **File → Import Copy of Existing Notes…**.
  Choose `~/Library/Application Support/ScratchPad`, the folder containing
  `index.json` and `notes/`. Import also works after creating native notes.
  Existing local IDs are kept unchanged; repeated imports do not duplicate notes.
- Use **⌘N** to create a note. Editing autosaves on a serial background queue;
  **⌘S** retries unsaved drafts. Native undo/redo works in the editor.
- Use **⇧⌘P** or the eye/pencil toolbar button to switch between text and Markdown
  preview. Preview supports headings, lists, tables, links, selectable text, and
  fenced code blocks with copy buttons. Returning to text preserves undo,
  selection, and the editor's scroll position for that note.
- **Editor → Font / Text Size** (also in the toolbar's **Aa** menu) offers SF Pro,
  SF Mono, Quattro, Barlow, IBM Plex Mono, and Cutive Mono at 12–18 pt. Font, size,
  and the **Readable Width** preference persist across launches. **⌘+ / ⌘−**
  adjust text size; readable width caps the text column at 804 points.
- **⌥⌘;**, the spelling toolbar button, and **Editor → Check Spelling While Typing**
  share the same native spelling state. Spelling starts off each launch;
  automatic spelling correction is disabled.
- The status bar shows word/character counts and save status.
- **⌘F** opens Find in Scratch for the active note. **⌘G** and **⇧⌘G** move
  between matches, and **Escape** closes the find bar.
- **⌘K** or **Navigate → Quick Open…** opens the jump palette. It searches the
  latest drafts across Scratches and Shelf, ranks title matches ahead of body
  matches, and shows up to eight results. Trash stays out of the palette.
  Use **↑ / ↓** (with wrapping), **Return**, or click a result to open it.
  **Escape**, **⌘K** again, or a click outside dismisses it and returns editor focus.
  The final row starts a note from the query (up to 240 Unicode scalars), or a
  blank note when the query is empty.
- **⌘[ / ⌘]**, the toolbar arrows, and **Navigate → Back / Forward** move through
  the last 50 note/collection visits. Back first dismisses an open palette.
  Opening a new destination after going back replaces the forward trail.
  Navigation clears the sidebar filter so the destination is visible; history
  lasts for the current app session and skips unavailable destinations.
- Search note content from the toolbar. The sidebar separates Scratches, Shelf,
  and Trash so imported notes remain accessible. Scratches are grouped into
  Today, Yesterday, Past 7 Days, Archive, and Forgotten (blank notes older than
  six calendar days). Groups refresh each minute and show counts for the current
  filter. Shelf and Trash sort by their membership timestamps.
- Use the **Scratch** menu, the **Scratch Actions** toolbar menu (ellipsis), or a
  note's context menu to **Move to Shelf**, **Remove from Shelf**, **Move to Trash**,
  or **Restore Scratch**. Trash notes remain read-only and have a **Restore**
  button above the editor. Restoring returns the note to its date group; moving
  to Trash clears Shelf membership. Moves preserve Markdown bytes and edit dates.
  Actions wait for pending saves; failed moves leave the visible membership
  unchanged. There is no permanent-delete action in the app.
- Quit and reopen to verify edits persist. Quit waits for submitted saves; a
  failed save keeps the app open with the draft available for retrying or copying.
- **File → Show Native Notes in Finder** opens the note store.

## Data compatibility

Scratch keeps its existing store at `~/Library/Application Support/ScratchNativeSpike`.
To bring across older notes, import from `~/Library/Application Support/ScratchPad`.
The first import copies and validates the source directory. Later imports merge
additional IDs while preserving local notes and metadata. For duplicate IDs,
Scratch keeps the version in its active library.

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
the same store and live edits from external editors are unsupported.
Each file replacement is atomic; a note and its index are separate writes, so an
interrupted save can leave an older index timestamp alongside newer note text.

## Validation

```bash
swift test --package-path native
./scripts/start-native.sh --build-only
```

Tests cover copied imports, original-store isolation, legacy metadata, missing
files/indexes, corrupt or unsupported indexes, unsafe paths, ordered rapid edits
across notes, retaining/retrying failed drafts before quit, bundled fonts, native
spelling callbacks, readable-width resizing, and typography changes that preserve
Unicode text and selection, Quick Open ranking/creation, bounded navigation
history, focus requests that wait for window attachment, calendar-based grouping,
metadata-only organization round trips, failed organization attempts, appearance persistence/fallbacks, and primary-text
contrast for all ten appearance/personality combinations. The macOS CI job
runs these tests and builds the app bundle.
