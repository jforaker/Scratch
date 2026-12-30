import SwiftUI
import ScratchCore

struct ContentView: View {
    @ObservedObject var model: ScratchModel
    @ObservedObject var preferences: EditorPreferences
    @State private var sidebarVisible = true
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        VStack(spacing: 0) {
            if let issue = model.issue ?? model.saveIssue {
                HStack(alignment: .top) {
                    Image(systemName: "exclamationmark.triangle")
                    Text(issue).textSelection(.enabled)
                    Spacer()
                    if !model.isReady {
                        Button("Retry Load", action: model.reload)
                    } else if !model.dirtyNotes.isEmpty {
                        Button("Retry Save", action: model.retrySaves)
                    }
                    Button("Dismiss") { model.issue = nil; model.saveIssue = nil }
                }
                .padding(12)
                .background(.yellow.opacity(0.15))
                Divider()
            }
            ScratchHeader(model: model, preferences: preferences, sidebarVisible: $sidebarVisible)
            Rectangle().fill(ScratchTokens.rule.color).frame(height: 0.5)
            HStack(spacing: 0) {
                if sidebarVisible {
                    ScratchSidebar(model: model, preferences: preferences)
                        .frame(width: 300)
                    Rectangle().fill(ScratchTokens.rule.color).frame(width: 0.5)
                }
                editorPane.frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
        .background(Color(nsColor: preferences.personality.ground))
        .foregroundStyle(ScratchTokens.ink.color)
        .preferredColorScheme(preferences.scheme.colorScheme)
        .tint(preferences.personality.accent.color)
        .accentColor(preferences.personality.accent.color)
        .overlay(alignment: .top) {
            if model.isQuickOpenVisible { QuickOpenPalette(model: model, preferences: preferences) }
        }
        .background {
            Button("Find in Scratch", action: model.openFind)
                .keyboardShortcut("f", modifiers: .control)
                .disabled(!model.canFind)
                .frame(width: 0, height: 0)
                .opacity(0)
                .accessibilityHidden(true)
        }
    }

    @ViewBuilder private var editorPane: some View {
        if let category = model.libraryCategory {
            ScratchLibrary(model: model, preferences: preferences, category: category)
        } else if let note = model.selectedNote {
            VStack(spacing: 0) {
                ScratchMetadata(model: model, preferences: preferences, note: note)
                if model.isFindVisible {
                    ScratchFindBar(model: model, preferences: preferences)
                }
                if note.metadata.trashedAt != nil {
                    HStack {
                        Text("This scratch is in Trash.")
                        Button("Restore") { model.organizeNote(note.id, action: .restore) }
                            .disabled(!model.canOrganize)
                    }
                        .font(.caption).foregroundStyle(.secondary).padding(8)
                }
                ZStack {
                    ScratchEditor(text: note.content, editable: note.metadata.trashedAt == nil,
                                  visible: !model.isPreviewing,
                                  focusOnAppear: model.focusEditorID == note.id,
                                  didFocus: {
                                      if model.focusEditorID == note.id { model.focusEditorID = nil }
                                  },
                                  interactionEnabled: !model.isQuickOpenVisible && !model.isBusy,
                                  findMatches: model.findMatches,
                                  activeFindMatch: model.activeFindRange,
                                  onFind: model.openFind,
                                  preferences: preferences) { text in
                        model.update(noteID: note.id, text: text)
                    }
                    .opacity(model.isPreviewing ? 0 : 1)
                    .allowsHitTesting(!model.isPreviewing)
                    .accessibilityHidden(model.isPreviewing)
                    if model.isPreviewing {
                        MarkdownPreviewContent(text: note.content, fontSize: 16, lineHeight: 25,
                            textInsetHorizontal: EditorPreferences.horizontalInset,
                            textInsetVertical: EditorPreferences.verticalInset,
                            contentMaxWidth: preferences.maximumWidth, darkMode: colorScheme == .dark, personality: preferences.personality)
                    }
                }
                .id(note.id)
                ScratchStatus(model: model, text: note.content)


            }
        } else if model.isReady {
            VStack(alignment: .leading, spacing: 14) {
                Text("Scratch").font(.system(size: 28, weight: .semibold))
                Text("A place for the thought you’re holding.").foregroundStyle(ScratchTokens.label.color)
                HStack {
                    Button("New Scratch", action: model.create).disabled(model.isBusy)
                    if model.canImport { Button("Import Existing Notes…", action: model.importNotes) }
                }
            }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading).padding(48)
        } else {
            if model.isBusy { ProgressView("Loading scratches…") }
            else { ContentUnavailableView("Couldn’t load notes", systemImage: "exclamationmark.triangle") }
        }
    }
}
