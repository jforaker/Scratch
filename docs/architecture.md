# Architecture

Scratch is a native macOS app built with SwiftUI and AppKit. The Swift package lives in `native/`. Notes are stored as Markdown files with a JSON metadata index.

## System overview

```mermaid
flowchart TD
    subgraph NativeApp["Scratch Native (SwiftUI + AppKit — native/)"]
        App["ScratchApp & AppDelegate<br/>Window scene, menus, quit save-barrier"]
        Views["SwiftUI Chrome<br/>ScratchHeader, ScratchSidebar,<br/>ScratchLibrary, QuickOpenPalette, ScratchFindBar"]
        Editor["ScratchEditor (NSViewRepresentable)<br/>ScratchScrollView + NSTextView"]
        Preview["MarkdownPreviewContent<br/>MarkdownUI + copyable code blocks"]
        Prefs["EditorPreferences<br/>Theme, personality, typography (UserDefaults)"]
        Model["ScratchModel (@MainActor)<br/>Draft state, selection, save tracking"]
    end

    subgraph Core["ScratchCore (Pure Swift library — native/Sources/ScratchCore)"]
        Grouping["NoteGrouping<br/>Calendar buckets & Shelf/Trash filtering"]
        QO["QuickOpen<br/>Token matching & title-first ranking"]
        Nav["NavigationHistory<br/>Bounded 50-entry Back/Forward stack"]
        Find["NoteFind<br/>Case-insensitive UTF-16 match ranges"]
        Store["NoteStore<br/>Atomic file writes, index validation, staged import"]
    end

    subgraph Disk["Local File System (Application Support)"]
        Index["index.json (v1)<br/>id, createdAt, updatedAt, shelvedAt, trashedAt"]
        Files["notes/&lt;id&gt;.md<br/>Raw UTF-8 plain text / Markdown"]
        LegacyStore["ScratchPad/ store<br/>(Optional one-way copy import source)"]
    end

    subgraph Tokens["Design System"]
        SCD["DesignTokens.swift<br/>Vendored small-currents-design v1.7.1"]
    end

    App --> Views
    App --> Model
    App --> Prefs
    Views --> Editor
    Views --> Preview
    Views --> SCD
    Editor --> Model
    Prefs --> SCD

    Model --> Grouping
    Model --> QO
    Model --> Nav
    Model --> Find
    Model -->|"Serial DispatchQueue"| Store

    Store --> Index
    Store --> Files
    LegacyStore -.->|"importCopy (staged & validated)"| Store
```

## Components

### 1. `ScratchCore` (`native/Sources/ScratchCore/`)

A platform-UI-independent Swift target containing domain rules and persistence:

- **`NoteStore.swift`:** Synchronous disk operations designed to execute on a single serial `DispatchQueue`. Manages `index.json` (schema version `1`) and `notes/<id>.md`. Rejects symbolic links and non-alphanumeric IDs, normalizes legacy `savedForLaterAt` fields into `shelvedAt`, reconstructs a missing index from file timestamps, fails visibly on corrupt indexes rather than silently dropping Shelf/Trash metadata, and performs staged copy-imports from an existing store.
- **`NoteGrouping.swift`:** Categorizes notes at render time relative to the current calendar day: `Trash` and `Shelf` take precedence via explicit timestamps; active scratches fall into `Today`, `Yesterday`, `Past 7 Days`, `Archive`, or `Forgotten` (blank notes older than 6 calendar days).
- **`QuickOpen.swift`:** Scores non-trashed notes against whitespace-tokenized queries (`0`: title prefix, `1`: title substring, `2`: all tokens in title, `3`: tokens across title/body, `4`: empty query recency), capped at 8 results plus a trailing create-from-query command.
- **`NavigationHistory.swift`:** Maintains an in-memory 50-entry session stack across notes and library categories. Skips currently unavailable destinations without deleting them so restored notes become navigable again.
- **`NoteFind.swift`:** Computes non-overlapping case-insensitive UTF-16 `NSRange` matches and cyclic next/previous indices for the in-note find bar.

### 2. `ScratchMac` (`native/Sources/ScratchMac/`)

The macOS executable target combining SwiftUI chrome with AppKit text controls:

- **`ScratchApp.swift` & `ScratchAppDelegate`:** Sets up the main window (`900×500` min, `1200×800` default), macOS menu bar commands (`Scratch`, `Navigate`, `Editor`, `File`, `Edit`), `Settings` scene, and `applicationShouldTerminate` barrier. On quit, the delegate flushes queued saves and blocks termination with an alert (reopening the window if closed) when any draft fails to persist.
- **`ScratchModel.swift`:** `@MainActor` state coordinator. Holds loaded `notes`, `dirtyNotes`, `pendingSaves`, active `selection`, `libraryCategory`, Quick Open state, and Find state. Dispatches all `NoteStore` calls onto the `com.scratchstudios.scratch.storage` serial queue and reconciles completion against the latest in-memory `Note` value so an older write completion never clears a newer unsaved edit.
- **`ScratchEditor.swift`:** Wraps a custom `NSTextView` (`ScratchTextView`) inside a width-constraining `NSScrollView` (`ScratchScrollView`). Disables rich text, graphics imports, smart quotes/dashes, grammar checking, and auto-correction. Applies typography updates (`font`, `lineHeight`) and temporary layout-manager attributes for Find highlights without mutating the underlying `NSTextStorage` string or resetting cursor selection and undo history. Remains mounted (hidden) while `MarkdownPreviewContent` is active.
- **`ScratchChrome.swift`, `ScratchLibrary.swift`, `QuickOpenPalette.swift`, `ScratchFindBar.swift`, `SettingsView.swift`:** Custom flat SwiftUI chrome (`60pt` header, collapsible `300pt` sidebar with minute-granularity `TimelineView` refreshes, `52pt` metadata bar, `32pt` status bar). Both Quick Open and Find wrap `NSTextField` via `NSViewRepresentable` to intercept arrow keys, `Return`, `Shift+Return`, and `Escape` at the AppKit field-editor delegate boundary.
- **`DesignTokens.swift` & `AppPalette.swift`:** Vendored Swift export from `small-currents-design` `v1.7.1`. Dynamic `NSColor` / SwiftUI `Color` pairs resolve `Paper` or `Night` values from the active `NSAppearance` across five color personalities, registering bundled TrueType fonts (`iAWriterQuattroS`, `Barlow`, `IBMPlexMono`, `CutiveMono`) at startup via `CTFontManagerRegisterFontsForURL`.

## Key data flows

1. **Typing and autosave:** Keystrokes mutate `NSTextView` directly -> `NSTextViewDelegate.textDidChange` calls `ScratchModel.update(noteID:text:)` -> updates `notes` in memory immediately (so Quick Open and sidebar titles reflect unsaved keystrokes), records the snapshot in `dirtyNotes`, increments `pendingSaves`, and enqueues `NoteStore.save(_:)` on the serial disk queue -> writes `notes/<id>.md` atomically, updates the entry's `updatedAt` in `index.json` atomically, and clears `dirtyNotes[id]` on the main actor only if no newer keystroke superseded that snapshot.
2. **Metadata-only organization:** Shelving, unshelving, trashing, or restoring a scratch waits until `dirtyNotes` and `pendingSaves` are empty, then mutates only `shelvedAt` or `trashedAt` inside `index.json`. The `.md` file bytes and `updatedAt` timestamp remain untouched.
3. **Quit barrier:** Closing the last window or pressing `⌘Q` triggers `applicationShouldTerminate` -> `ScratchModel.finishSaving` re-enqueues any dirty drafts followed by a barrier block on the serial disk queue -> replies `.terminateNow` / `true` only if `dirtyNotes.isEmpty`, otherwise presents an alert and keeps the draft open in memory.
