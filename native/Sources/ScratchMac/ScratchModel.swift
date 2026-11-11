import AppKit
import ScratchCore
import SwiftUI

enum CollectionScope: String, CaseIterable, Identifiable {
    case scratches = "Scratches", shelf = "Shelf", trash = "Trash"
    var id: String { rawValue }
}

@MainActor
final class ScratchModel: ObservableObject {
    let store: NoteStore
    private let disk = DispatchQueue(label: "com.scratchstudios.native-spike.storage", qos: .userInitiated)
    @Published private(set) var notes: [Note] = []
    @Published private(set) var dirtyNotes: [String: Note] = [:]
    @Published private(set) var pendingSaves = 0
    @Published private(set) var isReady = false
    @Published private(set) var isBusy = true
    @Published private(set) var storeExists = false
    @Published var selection: String?
    @Published var scope: CollectionScope = .scratches {
        didSet { selectFirstVisible() }
    }
    @Published var query = ""
    @Published var issue: String?
    @Published var saveIssue: String?
    @Published var focusEditorID: String?
    @Published private(set) var missingNoteCount = 0

    init(directory override: URL? = nil) {
        let arguments = CommandLine.arguments
        let directory: URL
        if let override {
            directory = override
        } else if let flag = arguments.firstIndex(of: "--store"), arguments.indices.contains(flag + 1) {
            directory = URL(fileURLWithPath: arguments[flag + 1], isDirectory: true)
        } else {
            let support = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            directory = support.appendingPathComponent("ScratchNativeSpike", isDirectory: true)
        }
        store = NoteStore(directory: directory)
        reload()
    }

    var canImport: Bool { isReady && !isBusy && !storeExists }
    var status: String {
        if !isReady { return isBusy ? "Loading…" : "Couldn’t load notes" }
        if pendingSaves > 0 { return "Saving…" }
        return dirtyNotes.isEmpty ? "Saved" : "Changes not saved"
    }

    var visibleNotes: [Note] {
        notes.filter { note in
            switch scope {
            case .scratches: return note.metadata.trashedAt == nil && note.metadata.shelvedAt == nil
            case .shelf: return note.metadata.trashedAt == nil && note.metadata.shelvedAt != nil
            case .trash: return note.metadata.trashedAt != nil
            }
        }
        .filter { query.isEmpty || $0.content.localizedCaseInsensitiveContains(query) }
        .sorted {
            if $0.metadata.updatedAt == $1.metadata.updatedAt { return $0.id < $1.id }
            return $0.metadata.updatedAt > $1.metadata.updatedAt
        }
    }

    var selectedNote: Note? { notes.first { $0.id == selection } }

    func reload() {
        guard dirtyNotes.isEmpty else { return }
        isBusy = true
        submit({ store in
            (try store.load(), FileManager.default.fileExists(atPath: store.directory.path))
        }) { result in
            self.isBusy = false
            switch result {
            case .success(let (loaded, exists)):
                self.apply(loaded)
                self.storeExists = exists
                self.isReady = true
                self.issue = nil
            case .failure(let error): self.issue = error.localizedDescription
            }
        }
    }

    func create() {
        guard isReady, !isBusy else { return }
        isBusy = true
        submit({ try $0.create() }) { result in
            self.isBusy = false
            switch result {
            case .success(let note):
                self.notes.append(note)
                self.storeExists = true
                self.query = ""
                self.scope = .scratches
                self.selection = note.id
                self.focusEditorID = note.id
            case .failure(let error): self.issue = error.localizedDescription
            }
        }
    }

    func update(noteID: String, text: String) {
        guard let index = notes.firstIndex(where: { $0.id == noteID }),
              notes[index].metadata.trashedAt == nil, notes[index].content != text else { return }
        notes[index].content = text
        notes[index].metadata.updatedAt = Date().timeIntervalSince1970 * 1000
        let note = notes[index]
        dirtyNotes[note.id] = note
        enqueueSave(note)
    }

    func retrySaves() {
        for note in dirtyNotes.values { enqueueSave(note) }
    }

    func finishSaving(completion: @escaping (Bool) -> Void) {
        retrySaves()
        // Completions are delivered to the main queue in submission order, so all
        // dirty-state updates are processed before this barrier's completion.
        submit({ _ in () }) { _ in completion(self.dirtyNotes.isEmpty) }
    }

    func importNotes() {
        guard canImport else { return }
        let panel = NSOpenPanel()
        panel.title = "Copy an existing Scratch store"
        panel.message = "Choose the ScratchPad folder containing index.json and notes. The original stays untouched."
        panel.canChooseDirectories = true
        panel.canChooseFiles = false
        panel.allowsMultipleSelection = false
        let support = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        panel.directoryURL = support.appendingPathComponent("ScratchPad")
        guard panel.runModal() == .OK, let url = panel.url else { return }
        isBusy = true
        submit({ try $0.importCopy(from: url) }) { result in
            self.isBusy = false
            switch result {
            case .success(let loaded):
                self.apply(loaded)
                self.storeExists = true
                self.issue = nil
            case .failure(let error): self.issue = error.localizedDescription
            }
        }
    }

    func revealStore() {
        let target = storeExists ? store.directory : store.directory.deletingLastPathComponent()
        NSWorkspace.shared.open(target)
    }

    func selectFirstVisible() { selection = visibleNotes.first?.id }

    private func apply(_ loaded: LoadedNotes) {
        notes = loaded.notes
        missingNoteCount = loaded.missingIDs.count
        selectFirstVisible()
    }

    private func enqueueSave(_ note: Note) {
        pendingSaves += 1
        submit({ try $0.save(note) }) { result in
            self.pendingSaves -= 1
            switch result {
            case .success:
                // An older completion must not mark a newer draft as saved.
                if self.dirtyNotes[note.id] == note { self.dirtyNotes.removeValue(forKey: note.id) }
                if self.dirtyNotes.isEmpty { self.saveIssue = nil }
            case .failure(let error): self.saveIssue = "Couldn’t save “\(note.title)”: \(error.localizedDescription)"
            }
        }
    }

    private func submit<T>(_ operation: @escaping (NoteStore) throws -> T,
                           completion: @escaping (Result<T, Error>) -> Void) {
        let store = store
        disk.async {
            let result = Result { try operation(store) }
            DispatchQueue.main.async { completion(result) }
        }
    }
}
