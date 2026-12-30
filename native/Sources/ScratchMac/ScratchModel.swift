import AppKit
import ScratchCore
import SwiftUI

typealias CollectionScope = NoteCollection

@MainActor
final class ScratchModel: ObservableObject {
    let store: NoteStore
    private let disk = DispatchQueue(label: "com.scratchstudios.scratch.storage", qos: .userInitiated)
    @Published private(set) var notes: [Note] = []
    @Published private(set) var dirtyNotes: [String: Note] = [:]
    @Published private(set) var pendingSaves = 0
    @Published private(set) var isReady = false
    @Published private(set) var isBusy = true
    @Published private(set) var storeExists = false
    private var changingDestination = false
    @Published private(set) var history = NavigationHistory()
    @Published var selection: String? {
        didSet { if !changingDestination { recordDestination() } }
    }
    @Published var scope: CollectionScope = .scratches {
        didSet { if !changingDestination { selectFirstVisible() } }
    }
    @Published private(set) var libraryCategory: NoteCategory?
    @Published var query = ""
    @Published var issue: String?
    @Published var saveIssue: String?
    @Published private(set) var isQuickOpenVisible = false
    @Published var quickOpenQuery = "" { didSet { quickOpenIndex = 0 } }
    @Published var quickOpenIndex = 0
    @Published private(set) var isFindVisible = false
    @Published var findQuery = "" { didSet { findIndex = 0 } }
    @Published var findIndex = 0
    @Published private(set) var findFocusToken = 0
    @Published var isPreviewing = false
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

    var canImport: Bool { isReady && !isBusy && dirtyNotes.isEmpty && pendingSaves == 0 }
    var status: String {
        if !isReady { return isBusy ? "Loading…" : "Couldn’t load notes" }
        if pendingSaves > 0 { return "Saving…" }
        return dirtyNotes.isEmpty ? "Saved" : "Changes not saved"
    }

    var visibleNotes: [Note] {
        notes.filter { scope.contains($0) }
        .filter { query.isEmpty || $0.content.localizedCaseInsensitiveContains(query) }
        .sorted {
            let a = scope == .shelf ? $0.metadata.shelvedAt ?? $0.timestamp : scope == .trash ? $0.metadata.trashedAt ?? $0.timestamp : $0.timestamp
            let b = scope == .shelf ? $1.metadata.shelvedAt ?? $1.timestamp : scope == .trash ? $1.metadata.trashedAt ?? $1.timestamp : $1.timestamp
            return a == b ? $0.id < $1.id : a > b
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

    func create() { create(content: "") }

    func create(content: String) {
        guard isReady, !isBusy else { return }
        isBusy = true
        dismissQuickOpen(restoreFocus: false)
        submit({ try $0.create(content: content) }) { result in
            self.isBusy = false
            switch result {
            case .success(let note):
                self.notes.append(note)
                self.storeExists = true
                self.showDestination(NavigationDestination(collection: .scratches, noteID: note.id), focus: true)
            case .failure(let error): self.issue = error.localizedDescription
            }
        }
    }

    var quickOpenResults: [QuickOpenResult] { QuickOpen.results(notes: notes, query: quickOpenQuery) }
    var activeQuickOpenIndex: Int { min(max(0, quickOpenIndex), quickOpenResults.count - 1) }
    var canFind: Bool { isReady && !isBusy && libraryCategory == nil && selectedNote != nil && !isQuickOpenVisible }
    var findMatches: [NSRange] {
        guard isFindVisible, let content = selectedNote?.content else { return [] }
        return NoteFind.matchRanges(in: content, query: findQuery)
    }
    var activeFindIndex: Int {
        let matches = findMatches
        guard !matches.isEmpty else { return 0 }
        return min(max(0, findIndex), matches.count - 1)
    }
    var activeFindRange: NSRange? {
        let matches = findMatches
        guard !matches.isEmpty else { return nil }
        return matches[min(max(0, findIndex), matches.count - 1)]
    }
    var canGoBack: Bool { isQuickOpenVisible || history.canTravel(.back, isAvailable: isAvailable) }
    var canGoForward: Bool { history.canTravel(.forward, isAvailable: isAvailable) }

    func openFind() {
        guard isReady, !isBusy, libraryCategory == nil, selectedNote != nil else { return }
        dismissQuickOpen(restoreFocus: false)
        focusEditorID = nil
        isFindVisible = true
        findFocusToken += 1
    }

    func closeFind(restoreFocus: Bool = true) {
        guard isFindVisible else { return }
        isFindVisible = false
        if restoreFocus, !isPreviewing { focusEditorID = selection }
    }

    func stepFind(by delta: Int) {
        let count = findMatches.count
        guard count > 0 else { return }
        findIndex = NoteFind.nextIndex(activeFindIndex, count: count, delta: delta)
    }

    func toggleQuickOpen() {
        guard isReady, !isBusy else { return }
        if isQuickOpenVisible { closeQuickOpen(); return }
        closeFind(restoreFocus: false)
        quickOpenQuery = ""
        quickOpenIndex = 0
        focusEditorID = nil
        isQuickOpenVisible = true
    }

    func closeQuickOpen() { dismissQuickOpen(restoreFocus: true) }

    private func dismissQuickOpen(restoreFocus: Bool) {
        guard isQuickOpenVisible else { return }
        isQuickOpenVisible = false
        if restoreFocus, !isPreviewing { focusEditorID = selection }
    }

    func moveQuickOpenSelection(by delta: Int) {
        quickOpenIndex = QuickOpen.nextIndex(activeQuickOpenIndex, count: quickOpenResults.count, delta: delta)
    }

    func activateQuickOpenSelection() { activateQuickOpen(quickOpenResults[activeQuickOpenIndex]) }

    func activateQuickOpen(_ result: QuickOpenResult) {
        guard isQuickOpenVisible, !isBusy else { return }
        dismissQuickOpen(restoreFocus: false)
        switch result.action {
        case .open(let id): openNote(id)
        case .create(let content): create(content: content)
        }
    }

    func showLibrary(_ category: NoteCategory) {
        let collection: NoteCollection = category == .trash ? .trash : category == .shelf ? .shelf : .scratches
        showDestination(NavigationDestination(collection: collection, noteID: nil, category: category), focus: false)
    }

    func returnFromLibrary() {
        if canGoBack { goBack() }
        else { showDestination(NavigationDestination(collection: .scratches,
            noteID: notes.first { $0.metadata.trashedAt == nil && $0.metadata.shelvedAt == nil }?.id), focus: true) }
    }

    func selectSidebarNote(_ note: Note) {
        let collection: NoteCollection = note.metadata.trashedAt != nil ? .trash : note.metadata.shelvedAt != nil ? .shelf : .scratches
        showDestination(NavigationDestination(collection: collection, noteID: note.id), focus: true)
    }

    func openNote(_ id: String) {
        guard let note = notes.first(where: { $0.id == id }), note.metadata.trashedAt == nil else { return }
        let collection: NoteCollection = note.metadata.shelvedAt == nil ? .scratches : .shelf
        showDestination(NavigationDestination(collection: collection, noteID: id), focus: true)
    }

    func goBack() { travel(.back) }
    func goForward() { travel(.forward) }

    private func travel(_ direction: NavigationDirection) {
        if direction == .back, isQuickOpenVisible { closeQuickOpen(); return }
        let available = isAvailable
        guard let destination = history.travel(direction, isAvailable: available) else { return }
        dismissQuickOpen(restoreFocus: false)
        showDestination(destination, record: false, focus: true)
    }

    private func isAvailable(_ destination: NavigationDestination) -> Bool {
        if destination.category != nil { return true }
        guard let id = destination.noteID else { return destination.collection != .scratches }
        return notes.contains { $0.id == id && destination.collection.contains($0) }
    }

    private func recordDestination() {
        let destination = NavigationDestination(collection: scope, noteID: selection, category: libraryCategory)
        if isAvailable(destination) { history.record(destination) }
    }

    private func showDestination(_ destination: NavigationDestination, record: Bool = true, focus: Bool) {
        changingDestination = true
        query = ""
        scope = destination.collection
        libraryCategory = destination.category
        selection = destination.noteID
        isFindVisible = false
        isPreviewing = false
        focusEditorID = focus ? selection : nil
        changingDestination = false
        if record { recordDestination() }
    }

    var canOrganize: Bool { isReady && !isBusy && pendingSaves == 0 && dirtyNotes.isEmpty }

    func organizeNote(_ id: String, action: NoteOrganizationAction) {
        guard canOrganize, notes.contains(where: { $0.id == id }) else { return }
        isBusy = true
        dismissQuickOpen(restoreFocus: false)
        submit({ try $0.organize(id: id, action: action) }) { result in
            self.isBusy = false
            switch result {
            case .success(let metadata):
                guard let index = self.notes.firstIndex(where: { $0.id == id }) else { return }
                self.notes[index].metadata = metadata
                if self.libraryCategory == nil, !self.visibleNotes.contains(where: { $0.id == self.selection }) { self.selectFirstVisible() }
                self.issue = nil
            case .failure(let error): self.issue = error.localizedDescription
            }
        }
    }

    func update(noteID: String, text: String) {
        guard !isBusy, let index = notes.firstIndex(where: { $0.id == noteID }),
              notes[index].metadata.trashedAt == nil, notes[index].content != text else { return }
        notes[index].content = text
        notes[index].metadata.updatedAt = Date().timeIntervalSince1970 * 1000
        let note = notes[index]
        dirtyNotes[note.id] = note
        enqueueSave(note)
    }

    func togglePreview() {
        isPreviewing.toggle()
        if !isPreviewing { focusEditorID = selection }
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
