# Technical Decisions

Key architectural and product decisions evidenced in the repository history, code comments, and owner input.

## 1. Build the macOS app with SwiftUI and AppKit

- **Decision:** Build `ScratchCore` and `ScratchMac` with Swift Package Manager. Use SwiftUI for layout and AppKit for text editing, responder focus, and application termination.
- **Consequences:** CI runs XCTest and builds the app bundle on macOS. The app keeps its existing bundle identity and note directory, and can copy notes from older libraries using the shared file format.

## 2. Raw plain-text `NSTextView` as primary surface, with secondary non-destructive Markdown preview

- **Context:** Rich-text note apps and live WYSIWYG Markdown editors mutate text as you type (smart quotes, auto-dashes, inline syntax hiding, auto-bullets), and AI chat boxes overload `Enter` to submit messages. Scratch needed an uninterrupted buffer for drafting raw Markdown and multi-line prompts.
- **Decision:** Use an AppKit `NSTextView` configured strictly for plain text (`isRichText = false`, smart quotes/dashes/autocorrect/grammar disabled, opt-in spell check defaulting to off each launch) and place rendered Markdown behind an explicit `Text` / `Preview` toggle (`⇧⌘P`) using `MarkdownUI`. Keep the `NSTextView` mounted (hidden) while previewing.
- **Why:** Guarantees predictable keystrokes when typing code fences, prompts, or notes, while still offering formatted reading and one-click code-block copying on demand. Hiding rather than unmounting `NSTextView` preserves the AppKit undo stack, cursor selection, and scroll position when toggling back to `Text`, and typography updates modify `NSTextStorage` attributes without replacing the string.
- **Alternatives considered:**
  - *Live inline Markdown editor (WYSIWYG / hybrid隐藏 syntax):* Shifts layout and cursor positions mid-sentence and interferes with raw prompt formatting.
  - *SwiftUI `TextEditor`:* Lacks fine-grained control over automatic substitutions, temporary layout-manager find highlights, readable-width container sizing (`804pt`), and first-responder timing on window attachment.
- **Consequences:** Requires custom `NSViewRepresentable` wrappers (`ScratchEditor`, `QuickOpenSearchField`, `FindSearchField`) to manage AppKit responder focus, key equivalents (`⌃F`, arrow navigation), and temporary highlight attributes.

## 3. Flat `<id>.md` files + `index.json` instead of an embedded database

- **Context:** Scratches need fast autosave on every keystroke, reversible organization (Shelf and Trash), and durability across app restarts or migrations without locking user text inside an opaque format.
- **Decision:** Store every note as an individual UTF-8 Markdown file (`notes/<id>.md`) paired with a single `index.json` (version `1`) storing millisecond timestamps (`createdAt`, `updatedAt`, `shelvedAt`, `trashedAt`), serialized on a dedicated background queue.
- **Why:** Note content remains human-readable in Finder and standard CLI tools. Shelving, unshelving, trashing, and restoring only rewrite `index.json`, leaving the Markdown file bytes and edit timestamps untouched. If `index.json` is missing, notes can still be reconstructed from `.md` file dates; if `index.json` is corrupt or from an unsupported version, `NoteStore` fails visibly rather than silently wiping Shelf/Trash decisions.
- **Alternatives considered:**
  - *SQLite / Core Data / SwiftData:* Offers transactional single-file updates across content and metadata, but makes notes opaque on disk and heavier to inspect or move between libraries.
  - *Filesystem folders or frontmatter inside `.md` files:* Putting `shelvedAt`/`trashedAt` inside note files mutates user text bytes and file modification dates whenever a note is organized.
- **Consequences:** Content and index updates are two separate atomic file writes, so an interrupted save could leave newer note text alongside an older index timestamp. On quit, `ScratchAppDelegate` blocks app termination until the serial save queue drains and cancels quitting with an alert if any draft fails to write.

## 4. Automatic calendar-based decay (`Forgotten` and `Archive`) instead of folders or tags

- **Context:** Traditional note apps accumulate untitled or obsolete drafts unless the user spends effort naming, tagging, and filing them.
- **Decision:** Derive note titles automatically from the first non-empty line (stripping leading Markdown markers) and compute sidebar buckets dynamically from timestamps (`Today`, `Yesterday`, `Past 7 Days`, `Archive`, plus `Forgotten` for empty notes older than six calendar days), reserving explicit user organization strictly for **Shelf** (pinning) and **Trash**.
- **Why:** Keeps note creation near zero cognitive cost — temporary thoughts naturally age out of `Today` into `Past 7 Days` and `Archive`, abandoned blank scratches sweep themselves into `Forgotten`, and reusable references stay accessible on the `Shelf` or via `⌘K` Quick Open.
- **Alternatives considered:**
  - *User-managed folders or per-note color tags:* Early iterations explored tabs and per-note color tags (later removed, e.g. commit `aaf20bf`), as manual categorization added friction against the scratchpad workflow.
- **Consequences:** The sidebar refreshes every 60 seconds via `TimelineView` so date boundaries roll over automatically without restarting the app.

## 5. Vendored Small Currents Design System tokens with runtime appearance personalities

- **Context:** Scratch shares a visual language (surfaces separated by ground shifts and `0.5pt`/`1px` hairlines rather than drop shadows, plus calibrated contrast ratios) with Jake's broader suite of tools (`small-currents-design`).
- **Decision:** Vendor the generated Swift token export (`DesignTokens.swift`) from `small-currents-design` (`v1.7.1`) directly into `ScratchMac`, pairing `System` / `Paper` / `Night` appearances with five selectable instrument personalities (`Survey Blue`, `Cyanotype`, `Kelp`, `Phosphor`, `Slate`).
- **Why:** Keeps token generation outside the app build and provides consistent Paper/Night contrast (tested in `AppearanceTests.swift` to exceed `7:1` primary text contrast across all 10 appearance × personality combinations).
- **Alternatives considered:**
  - *Standard macOS vibrancy and system semantic colors:* Easier default styling, but loses the flat paper-like reading surface and cross-app palette cohesion.
- **Consequences:** Token updates in `small-currents-design` are pulled in by regenerating and committing `DesignTokens.swift`, covered by automated contrast and persistence unit tests.
