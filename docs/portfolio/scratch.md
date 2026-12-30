---
id: scratch
title: "Scratch — plain-text macOS scratchpad for uninterrupted Markdown drafting"
category: project
kind: fact
summary: "Scratch is a personal macOS plain-text scratchpad for fast freehand typing, raw Markdown notes, and multi-line prompt drafting without live formatting friction, with automatic calendar-based aging and secondary Markdown preview. Built and used daily by Jake locally (not on the Mac App Store or publicly distributed). Built with SwiftUI and AppKit."
tags: [macos, swift, swiftui, appkit, markdown, scratchpad, plain-text, design-tokens, desktop-app]
visibility: public
clearance: pending
verification: evidenced
updated: 2026-12-10
evidence:
  - kind: repository
    label: Scratch source repository and READMEs
    ref: https://github.com/jforaker/ScratchPadMacOS
  - kind: owner-statement
    label: "Jake Foraker on motivation, daily personal use, and Swift-only target"
  - kind: asset
    label: Light and dark screenshots of Scratch Native running with sample notes
related: []
project:
  name: Scratch
  tagline: "Zero-formatting macOS scratchpad where ephemeral notes settle by time."
  status: internal-tool
  statusDetail: "Personal daily-driver macOS app built and run locally from source (not on the Mac App Store or distributed as a public binary). Built as a SwiftUI and AppKit executable."
  ownership: independent
  featured: false
  domains: [macOS Desktop, Developer Productivity, Text Editing, Design Systems]
  stack: [Swift 5.10, SwiftUI, AppKit, MarkdownUI, Small Currents Design System, XCTest]
  highlights:
    - "Plain-text AppKit NSTextView editing surface with smart quotes, auto-dashes, and auto-correction disabled so multi-line prompts and raw Markdown type without interference."
    - "Non-destructive secondary Markdown preview (Shift+Cmd+P) via MarkdownUI with copyable fenced code blocks while keeping NSTextView alive to preserve undo history, selection, and scroll position."
    - "Automatic time-based categorization (Today, Yesterday, Past 7 Days, Archive, and Forgotten for blank notes older than six days) paired with explicit metadata-only Shelf and Trash collections."
    - "Keyboard-first navigation featuring a Cmd+K Quick Open jump-and-create palette with title-first token ranking, in-note Find (Cmd+F / Ctrl+F), and a 50-entry Back/Forward session history (Cmd+[ / Cmd+])."
    - "Flat UTF-8 Markdown file storage (<id>.md + version-1 index.json) serialized on a background queue with an app-termination save barrier and staged non-destructive store import."
    - "Vendored Small Currents Design System tokens supporting System, Paper, and Night modes across five color personalities verified for >7:1 primary text contrast."
  demonstrates:
    - "Validated note imports preserve the existing Markdown and JSON file format."
    - "Careful AppKit integration inside SwiftUI (NSViewRepresentable responder timing, field-editor command interception, temporary layout-manager highlights, and non-mutating typography updates)."
    - "Defensive local-first persistence with atomic file writes, symlink and path validation, corrupt-index error surfacing, and quit-time draft protection."
    - "Native theming with vendored Swift tokens from small-currents-design."
  limitations:
    - "Local source build only with ad-hoc code signing; not notarized or packaged for public distribution or the Mac App Store."
    - "Single-instance local file store without cloud sync, file-watcher reload for concurrent external editors, or permanent-delete UI in the current Swift milestone."
  media:
    - asset: scratch/editor-light.png
      alt: "Scratch Native in Paper (light) mode with the Cyanotype palette, showing time-grouped sidebar sections and a raw Markdown note in the plain-text editor."
      caption: "Paper appearance with Cyanotype accent and Quattro font. Notes shown are synthetic sample data."
    - asset: scratch/editor-dark.png
      alt: "Scratch Native in Night (dark) mode showing the same plain-text Markdown scratch, metadata bar, and line/column status rail."
      caption: "Night appearance with Cyanotype accent. Sample data shown."
    - asset: scratch/preview-dark.png
      alt: "Scratch Native in Night mode switched to secondary Markdown Preview, rendering headings, bullet lists, inline code, and a copyable Swift code block."
      caption: "Secondary Markdown preview (Shift+Cmd+P) with one-click code block copy. Sample data shown."
    - asset: scratch/quick-open-light.png
      alt: "Quick Open (Cmd+K) modal palette in Paper mode filtering scratches by the query 'prompt' with an option to create a new scratch from the query."
      caption: "Quick Open (Cmd+K) ranks title matches ahead of body matches and offers instant creation from the query. Sample data shown."
  diagrams:
    - id: system
      title: Scratch Native architecture and storage flow
      groups:
        - { id: ui, label: "ScratchMac UI (SwiftUI + AppKit)" }
        - { id: state, label: "State & Preferences" }
        - { id: core, label: "ScratchCore (Pure Swift)" }
        - { id: disk, label: "Local File System" }
      nodes:
        - { id: chrome, label: Window & Chrome, group: ui, kind: client, detail: "Custom flat header, collapsible sidebar, library views, and macOS menu commands." }
        - { id: editor, label: NSTextView Editor, group: ui, kind: interface, detail: "Plain-text AppKit editor with readable width cap and temporary Find highlights." }
        - { id: preview, label: Markdown Preview, group: ui, kind: interface, detail: "Secondary MarkdownUI renderer with copyable fenced code blocks." }
        - { id: palette, label: Quick Open & Find, group: ui, kind: interface, detail: "AppKit field-editor wrappers handling keyboard navigation and instant jump/create." }
        - { id: model, label: ScratchModel, group: state, kind: process, detail: "Main-actor state coordinator tracking live drafts, selection, and pending saves." }
        - { id: prefs, label: EditorPreferences & Tokens, group: state, kind: store, detail: "UserDefaults persistence and vendored Small Currents Design System palettes." }
        - { id: domain, label: Grouping & Search, group: core, kind: process, detail: "Calendar bucketing, Quick Open ranking, NoteFind ranges, and 50-entry visit history." }
        - { id: notestore, label: NoteStore, group: core, kind: process, detail: "Synchronous atomic disk persistence, index validation, and staged store import." }
        - { id: mdfiles, label: "Markdown Files (<id>.md)", group: disk, kind: store, detail: "Individual UTF-8 plain-text files stored in Application Support." }
        - { id: indexjson, label: "Note Index (index.json)", group: disk, kind: store, detail: "Version-1 metadata storing created, updated, shelved, and trashed timestamps." }
      edges:
        - { from: chrome, to: model, label: user actions }
        - { from: editor, to: model, label: text changes }
        - { from: palette, to: model, label: query & jump }
        - { from: model, to: preview, label: live draft text }
        - { from: prefs, to: chrome, label: theme & tokens }
        - { from: prefs, to: editor, label: font & appearance }
        - { from: prefs, to: preview, label: theme & width }
        - { from: model, to: domain, label: rank & categorize }
        - { from: model, to: notestore, label: serial save queue }
        - { from: notestore, to: mdfiles, label: atomic UTF-8 write }
        - { from: notestore, to: indexjson, label: atomic metadata write }
  decisions:
    - id: native-swift-app
      title: Build Scratch with SwiftUI and AppKit
      decision: "Use Swift Package Manager for ScratchCore and ScratchMac."
      rationale:
        - Use AppKit directly for responder focus, keyboard shortcuts, and quit-time save barriers.
        - Keep the existing note format and support validated copy imports.
      consequences:
        - "CI runs XCTest and builds the macOS app bundle."
    - id: raw-text-primary-secondary-preview
      title: Keep plain-text NSTextView primary and Markdown preview secondary
      context: "Heavy note apps and live WYSIWYG editors mutate characters and shift layout mid-thought, while AI chat inputs handle Enter inconsistently when drafting multi-line prompts."
      decision: "Use a strict plain-text AppKit NSTextView with substitutions disabled as the primary surface, and place rendered Markdown behind an explicit Shift+Cmd+P toggle while keeping NSTextView mounted underneath."
      rationale:
        - Ensure every Return, backtick, and quote behaves predictably during fast freehand typing.
        - Preserve AppKit undo history, cursor selection, and scroll offset across Text/Preview switches.
      alternatives:
        - { option: "Live WYSIWYG inline Markdown rendering", tradeoff: "Hides raw syntax when formatting prompts and introduces cursor-jump friction." }
        - { option: "SwiftUI TextEditor", tradeoff: "Insufficient control over text substitutions, readable-width container layout, and temporary find highlighting." }
      consequences:
        - "Requires custom NSViewRepresentable coordinators to update typography and highlights without mutating NSTextStorage text."
    - id: flat-markdown-files-plus-json-index
      title: Persist notes as individual Markdown files paired with a metadata index
      context: "Notes must autosave continuously on background queues, stay accessible outside the app, and support reversible Shelf and Trash actions without altering note contents."
      decision: "Write each note to notes/<id>.md and store timestamps (createdAt, updatedAt, shelvedAt, trashedAt) in a version-1 index.json."
      rationale:
        - Keep user text in plain UTF-8 files readable by any editor or CLI tool.
        - Allow Shelf and Trash transitions to touch only index.json without mutating Markdown bytes or edit timestamps.
        - Reconstruct missing indexes from file dates while failing visibly on corrupt indexes to protect collection metadata.
      alternatives:
        - { option: "SQLite or SwiftData store", tradeoff: "Provides single-transaction updates but locks notes in an opaque binary store." }
        - { option: "YAML frontmatter inside Markdown files", tradeoff: "Couples organization metadata to user note content and rewrites note files on Shelf/Trash moves." }
      consequences:
        - "Note file and index writes are separate atomic operations; an NSApplicationDelegate termination barrier flushes saves before quit and blocks closing if a write fails."
    - id: time-based-decay-over-manual-filing
      title: Organize notes automatically by time decay rather than folders or tags
      context: "Manual naming, tagging, and folder hierarchies add friction that discourages jotting quick ephemeral thoughts."
      decision: "Derive titles from the first line and group notes automatically into Today, Yesterday, Past 7 Days, Archive, and Forgotten (blank notes older than six days), limiting manual organization to Shelf and Trash."
      rationale:
        - Let ephemeral notes settle out of view naturally as time passes without cleanup chores.
        - Keep reusable templates or active references one click away via Shelf or Cmd+K Quick Open.
      alternatives:
        - { option: "Folders or per-note color tags", tradeoff: "Requires upfront categorization decisions; early per-note color tags were removed in favor of zero-effort aging." }
      consequences:
        - "Sidebar groups refresh every minute via TimelineView so calendar rollovers update live."
  processes:
    - id: draft-save-and-lifecycle
      title: Ephemeral note lifecycle from capture to archive
      steps:
        - { label: Capture scratch, detail: "User creates a blank scratch (Cmd+N) or starts one titled from a Quick Open query (Cmd+K) and types raw plain text.", actor: human }
        - { label: Update live draft, detail: "ScratchModel updates in-memory note state immediately on each keystroke so sidebar titles and Quick Open reflect unsaved text.", actor: automation }
        - { label: Serialize atomic save, detail: "Serial background queue writes notes/<id>.md atomically and updates updatedAt in index.json, clearing dirty state only if no newer edit arrived.", actor: automation }
        - { label: Secondary preview or copy, detail: "User optionally toggles Shift+Cmd+P to inspect rendered Markdown or copy fenced code blocks, or copies the raw draft into an agent prompt.", actor: human }
        - { label: Automatic aging or shelving, detail: "Active notes age automatically through Today, Yesterday, Past 7 Days, and Archive (or Forgotten if left blank), while pinned notes stay on the Shelf.", actor: data }
        - { label: Quit save barrier, detail: "On app quit, NSApplicationDelegate flushes pending saves and blocks termination with a recovery alert if any draft fails to persist.", actor: automation }
---

## Problem

Heavyweight workspaces like Notion and rich-text apps like Apple Notes optimize for formatting, folders, and permanent documents rather than disposable thought capture. At the same time, drafting multi-line prompts directly inside AI chat and agent interfaces causes constant micro-friction because every input box treats `Enter`, `Shift+Enter`, and paste formatting differently. Jake needed a fast, zero-formatting macOS scratchpad where pressing Return always inserts a newline, raw Markdown stays untouched while typing, and ephemeral notes do not demand filing or cleanup.

## Approach

Scratch centers on a plain-text AppKit `NSTextView` with smart quotes, dashes, and auto-correction turned off, paired with a secondary `MarkdownUI` preview (`⇧⌘P`) that keeps the underlying text view alive so undo history, cursor selection, and scroll position persist across mode switches. Notes save continuously as individual UTF-8 `<id>.md` files alongside a lightweight `index.json` on a serial background queue protected by an app-quit save barrier. Instead of folders or tags, notes derive titles from their first line and settle automatically into calendar buckets (`Today`, `Yesterday`, `Past 7 Days`, `Archive`, and `Forgotten` for older blank notes), with `⌘K` Quick Open and a metadata-only `Shelf` for recurring references. The app uses SwiftUI and AppKit (`ScratchCore` + `ScratchMac`) styled with vendored `small-currents-design` tokens across Paper and Night appearances and five color personalities.

## Outcomes

Jake uses Scratch daily on macOS as a personal scratchpad and prompt-drafting buffer. Scratch can import a validated copy of an older note library while preserving its source files. XCTest exercises the Swift implementation with suites covering storage edge cases, rapid concurrent edits, quit-barrier failure handling, Quick Open ranking, navigation history, and `>7:1` primary text contrast across all ten appearance and personality combinations.

## Limitations

Scratch is a personal local tool built from source with ad-hoc code signing and is not notarized, packaged for public release, or available on the Mac App Store. Its file store assumes single-process ownership on one Mac without cloud sync, external file-watcher reloading, or a permanent-delete UI action.

## What it demonstrates

Scratch shows disciplined product restraint and native macOS engineering: solving AppKit-in-SwiftUI details such as deferred first-responder attachment, field-editor key interception, temporary layout-manager find highlights, and non-destructive typography changes that preserve Unicode selections and undo stacks. It preserves older libraries through staged copy imports and uses the Small Currents Design System for native theming.
