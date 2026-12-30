# Scratch

Scratch is a plain-text macOS scratchpad for fast, uninterrupted freehand typing and ephemeral notes.

![Scratch in Paper theme](screenshots/editor-light.png)

## The problem

Rich note apps (such as Notion or Apple Notes) optimize for formatting, hierarchy, and permanent filing. Meanwhile, AI chat and agent interfaces each treat `Enter`, `Shift+Enter`, and pasting differently, turning multi-line prompt drafting into friction when moving fast.

Scratch provides a zero-formatting plain-text buffer where pressing Return always inserts a newline, smart quotes and auto-correction stay off, Markdown preview is secondary (`⇧⌘P`) rather than live-inline, and notes organize themselves automatically by time without manual filing.

## Who it is for

Scratch is built and used day-to-day by Jake Foraker as a personal macOS tool.

## Current status

- **Personal daily driver, local builds only.** Not distributed on the Mac App Store, Homebrew, or public release channels.
- **Native macOS app.** Scratch uses SwiftUI and AppKit and targets macOS 14 or later.

## How it works

- **Raw plain-text editor first:** Backed by AppKit `NSTextView` (`isRichText = false`, smart quotes/dashes/autocorrect disabled, opt-in spell check via `⌥⌘;` that resets off on launch). Supports 6 fonts (`SF Pro`, `SF Mono`, `Quattro`, `Barlow`, `IBM Plex Mono`, `Cutive Mono`) at `12–18pt` and an optional `804pt` readable column width.
- **Secondary Markdown preview (`⇧⌘P`):** Renders headings, lists, tables, links, and fenced code blocks (with one-click copy buttons) via `MarkdownUI` while keeping the underlying `NSTextView` instance alive so undo history, selection, and scroll offset survive mode switches.
- **Automatic time-based organization:** Active notes group automatically into `Today`, `Yesterday`, `Past 7 Days`, `Archive`, and `Forgotten` (empty scratches older than six calendar days). Explicit organization is limited to pinning a scratch to the **Shelf** or moving it to **Trash** (reversible, read-only until restored).
- **Keyboard-driven navigation:** Quick Open (`⌘K`) searches live drafts across Scratches and Shelf (ranking title prefix and substring matches ahead of body matches) or creates a new scratch from the typed query. Session visit history (`⌘[` / `⌘]`) steps through up to 50 recent notes and library views, and `⌘F` / `⌃F` highlights matches in the active scratch.
- **Small Currents Design System:** Surfaces, hairlines, and high-contrast ink tokens come from `small-currents-design` (`v1.7.1`), pairing three appearance modes (`System`, `Paper`, `Night`) with five instrument color personalities (`Survey Blue`, `Cyanotype`, `Kelp`, `Phosphor`, `Slate`).
- **Plain-file persistence:** Notes live on disk as individual UTF-8 `<id>.md` files alongside a versioned `index.json` holding millisecond timestamps (`createdAt`, `updatedAt`, `shelvedAt`, `trashedAt`). Background saves serialize on a dedicated queue, and quitting waits for in-flight writes (cancelling termination if a draft fails to save).

| Night editor | Night Markdown preview | Quick Open (`⌘K`) |
| --- | --- | --- |
| ![Night editor](screenshots/editor-dark.png) | ![Night preview](screenshots/preview-dark.png) | ![Quick Open](screenshots/quick-open-light.png) |

*(Screenshots show synthetic sample notes in an isolated store.)*

## How to run it

Requires **macOS 14+** and **Xcode 15.3+ / Swift 5.10+**.

```bash
# Build, ad-hoc sign, and launch native/.build/app/Scratch Native.app
./scripts/start-native.sh

# Run with an isolated store directory
./scripts/start-native.sh --store /tmp/scratch-experiment

# Run the ScratchCore + ScratchMac test suites
swift test --package-path native
```

By default, Scratch reads and writes `~/Library/Application Support/ScratchNativeSpike` and can import a validated copy of `~/Library/Application Support/ScratchPad` via **File → Import Copy of Existing Notes…** without mutating the original folder.
