import SwiftUI

struct ContentView: View {
    @ObservedObject var model: ScratchModel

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
            NavigationSplitView {
                VStack(spacing: 0) {
                    Picker("Collection", selection: $model.scope) {
                        ForEach(CollectionScope.allCases) { scope in
                            Text(scope.rawValue).tag(scope)
                        }
                    }
                    .pickerStyle(.segmented)
                    .padding(10)
                    List(selection: $model.selection) {
                        ForEach(model.visibleNotes) { note in
                            VStack(alignment: .leading, spacing: 4) {
                                Text(note.title).lineLimit(1)
                                Text(Date(timeIntervalSince1970: note.metadata.updatedAt / 1000), style: .date)
                                    .font(.caption).foregroundStyle(.secondary)
                            }
                            .padding(.vertical, 3)
                            .tag(note.id)
                        }
                    }
                    if model.missingNoteCount > 0 {
                        Text("\(model.missingNoteCount) indexed note files are missing. Their metadata is preserved.")
                            .font(.caption).foregroundStyle(.secondary).padding(10)
                    }
                }
                .navigationTitle("Scratch Native")
                .searchable(text: $model.query, prompt: "Search scratches")
                .onChange(of: model.query) { _, _ in
                    if !model.visibleNotes.contains(where: { $0.id == model.selection }) {
                        model.selectFirstVisible()
                    }
                }
                .navigationSplitViewColumnWidth(min: 260, ideal: 290)
            } detail: {
                if let note = model.selectedNote {
                    VStack(spacing: 0) {
                        if note.metadata.trashedAt != nil {
                            Text("Trash is read-only in this spike.")
                                .font(.caption).foregroundStyle(.secondary).padding(8)
                        }
                        ScratchEditor(text: note.content, editable: note.metadata.trashedAt == nil,
                                      focusOnAppear: model.focusEditorID == note.id,
                                      didFocus: { model.focusEditorID = nil }) { text in
                            model.update(noteID: note.id, text: text)
                        }
                        .id(note.id)
                    }
                } else if model.isReady {
                    ContentUnavailableView {
                        Label(model.query.isEmpty ? "Your scratches" : "No matching scratches", systemImage: "note.text")
                    } description: {
                        Text("Create a scratch with ⌘N, or import a copy of your existing notes.")
                    } actions: {
                        if model.canImport { Button("Import Existing Notes…", action: model.importNotes) }
                        Button("New Scratch", action: model.create).disabled(model.isBusy)
                    }
                } else {
                    if model.isBusy { ProgressView("Loading scratches…") }
                    else { ContentUnavailableView("Couldn’t load notes", systemImage: "exclamationmark.triangle") }
                }
            }
        }
        .toolbar {
            ToolbarItem { Text(model.status).font(.caption).foregroundStyle(.secondary) }
            ToolbarItem {
                Button(action: model.create) { Label("New Scratch", systemImage: "square.and.pencil") }
                    .disabled(!model.isReady || model.isBusy)
            }
        }
    }
}
