import Foundation

public struct Note: Identifiable, Equatable, Sendable {
    public var metadata: NoteMetadata
    public var content: String
    public var id: String { metadata.id }
    public var title: String {
        let firstLine = content.components(separatedBy: .newlines)
            .map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.first { !$0.isEmpty } ?? ""
        let stripped = ["^#{1,6}\\s+", "^>\\s+", "^[-*+]\\s+", "^\\d+\\.\\s+", "^`{1,3}"].reduce(firstLine) {
            $0.replacingOccurrences(of: $1, with: "", options: .regularExpression)
        }.trimmingCharacters(in: .whitespacesAndNewlines)
        return stripped.isEmpty ? "Untitled scratch" : stripped
    }
}

public struct NoteMetadata: Codable, Equatable, Sendable {
    public let id: String
    public let createdAt: Double
    public var updatedAt: Double
    public var shelvedAt: Double?
    public var trashedAt: Double?

    public init(id: String, createdAt: Double, updatedAt: Double,
                shelvedAt: Double? = nil, trashedAt: Double? = nil) {
        self.id = id
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.shelvedAt = shelvedAt
        self.trashedAt = trashedAt
    }

    private enum CodingKeys: String, CodingKey {
        case id, createdAt, updatedAt, shelvedAt, trashedAt, savedForLaterAt
    }

    public init(from decoder: Decoder) throws {
        let fields = try decoder.container(keyedBy: CodingKeys.self)
        id = try fields.decode(String.self, forKey: .id)
        createdAt = try fields.decode(Double.self, forKey: .createdAt)
        updatedAt = try fields.decode(Double.self, forKey: .updatedAt)
        shelvedAt = Self.timestamp(fields, .shelvedAt) ?? Self.timestamp(fields, .savedForLaterAt)
        trashedAt = Self.timestamp(fields, .trashedAt)
    }

    public func encode(to encoder: Encoder) throws {
        var fields = encoder.container(keyedBy: CodingKeys.self)
        try fields.encode(id, forKey: .id)
        try fields.encode(createdAt, forKey: .createdAt)
        try fields.encode(updatedAt, forKey: .updatedAt)
        try fields.encode(shelvedAt, forKey: .shelvedAt)
        try fields.encode(trashedAt, forKey: .trashedAt)
    }

    private static func timestamp(_ fields: KeyedDecodingContainer<CodingKeys>,
                                  _ key: CodingKeys) -> Double? {
        if let number = try? fields.decode(Double.self, forKey: key), number.isFinite, number > 0 {
            return number
        }
        if let string = try? fields.decode(String.self, forKey: key) {
            let formatter = ISO8601DateFormatter()
            formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
            if let date = formatter.date(from: string) ?? ISO8601DateFormatter().date(from: string) {
                return date.timeIntervalSince1970 * 1000
            }
        }
        return nil
    }
}

public enum NoteStoreError: LocalizedError {
    case invalidStore(String)
    case unknownNote

    public var errorDescription: String? {
        switch self {
        case .invalidStore(let reason): return "Couldn’t read the Scratch store: \(reason)"
        case .unknownNote: return "This scratch is no longer in the note index. Its draft has been kept in memory."
        }
    }
}

public struct LoadedNotes: Sendable {
    public var notes: [Note]
    public var missingIDs: [String]
}

private struct NoteIndex: Codable {
    var version = 1
    var notes: [NoteMetadata]
}

/// Synchronous disk operations. Call on one serial queue, never on the UI thread.
/// Uses the React Native app's Markdown files and millisecond-timestamp index format.
public final class NoteStore: Sendable {
    public let directory: URL
    private var files: FileManager { .default }
    private var notesDirectory: URL { directory.appendingPathComponent("notes", isDirectory: true) }
    private var indexURL: URL { directory.appendingPathComponent("index.json") }

    public init(directory: URL) { self.directory = directory.standardizedFileURL }

    public func load() throws -> LoadedNotes {
        let entries = try readEntries()
        var notes: [Note] = []
        var missingIDs: [String] = []
        for entry in entries {
            let url = try noteURL(entry.id)
            guard files.fileExists(atPath: url.path) else {
                missingIDs.append(entry.id)
                continue
            }
            try rejectSymlink(url)
            notes.append(Note(metadata: entry, content: try String(contentsOf: url, encoding: .utf8)))
        }
        return LoadedNotes(notes: notes, missingIDs: missingIDs)
    }

    public func create(content: String = "") throws -> Note {
        var entries = try readEntries()
        let now = Date().timeIntervalSince1970 * 1000
        let note = Note(metadata: NoteMetadata(
            id: UUID().uuidString.replacingOccurrences(of: "-", with: "").lowercased(),
            createdAt: now, updatedAt: now), content: content)
        try files.createDirectory(at: notesDirectory, withIntermediateDirectories: true)
        let url = try noteURL(note.id)
        try note.content.write(to: url, atomically: true, encoding: .utf8)
        entries.append(note.metadata)
        do {
            try writeIndex(entries)
        } catch {
            // A failed create must not leave an invisible scratch behind.
            try? files.removeItem(at: url)
            throw error
        }
        return note
    }

    public func save(_ note: Note) throws {
        // Read just metadata, not every note's content, for each save. Keep entries
        // whose files are missing so saving another note cannot erase their metadata.
        var entries = try readEntries()
        guard let index = entries.firstIndex(where: { $0.id == note.id }) else {
            throw NoteStoreError.unknownNote
        }
        let url = try noteURL(note.id)
        if files.fileExists(atPath: url.path) { try rejectSymlink(url) }
        try note.content.write(to: url, atomically: true, encoding: .utf8)
        entries[index] = note.metadata
        try writeIndex(entries)
    }

    /// Organization changes only the index. Markdown bytes and edit dates stay intact.
    public func organize(id: String, action: NoteOrganizationAction, at date: Date = Date()) throws -> NoteMetadata {
        var entries = try readEntries()
        guard let index = entries.firstIndex(where: { $0.id == id }) else { throw NoteStoreError.unknownNote }
        let timestamp = date.timeIntervalSince1970 * 1000
        switch action {
        case .shelve:
            guard entries[index].trashedAt == nil else { throw NoteStoreError.invalidStore("restore the note before shelving it.") }
            entries[index].shelvedAt = timestamp
        case .unshelve: entries[index].shelvedAt = nil
        case .trash:
            entries[index].trashedAt = timestamp
            entries[index].shelvedAt = nil
        case .restore: entries[index].trashedAt = nil
        }
        try writeIndex(entries)
        return entries[index]
    }

    /// Stage and validate before publishing a copy; never mutate the source.
    public func importCopy(from source: URL) throws -> LoadedNotes {
        let sourceStore = NoteStore(directory: source)
        guard directory != sourceStore.directory, !directory.path.hasPrefix(sourceStore.directory.path + "/") else {
            throw NoteStoreError.invalidStore("the import destination must be outside the source store.")
        }
        guard files.fileExists(atPath: sourceStore.notesDirectory.path) else {
            throw NoteStoreError.invalidStore("choose the ScratchPad folder containing its notes folder.")
        }
        _ = try sourceStore.load()
        if files.fileExists(atPath: directory.path) {
            var entries = try readEntries()
            let existingIDs = Set(entries.map(\.id))
            let incoming = try sourceStore.readEntries()
            var addedFiles: [URL] = []
            do {
                for entry in incoming where !existingIDs.contains(entry.id) {
                    let destination = try noteURL(entry.id)
                    // Keep local content even if it is not currently indexed.
                    guard !files.fileExists(atPath: destination.path) else { continue }
                    let original = try sourceStore.noteURL(entry.id)
                    if files.fileExists(atPath: original.path) {
                        try files.copyItem(at: original, to: destination)
                        addedFiles.append(destination)
                    }
                    entries.append(entry)
                }
                try writeIndex(entries)
            } catch {
                for url in addedFiles { try? files.removeItem(at: url) }
                throw error
            }
            return try load()
        }
        let parent = directory.deletingLastPathComponent()
        try files.createDirectory(at: parent, withIntermediateDirectories: true)
        let staging = parent.appendingPathComponent(".scratch-import-\(UUID().uuidString)")
        defer { try? files.removeItem(at: staging) }
        try files.copyItem(at: source, to: staging)
        let loaded = try NoteStore(directory: staging).load()
        try files.moveItem(at: staging, to: directory)
        return loaded
    }

    private func readEntries() throws -> [NoteMetadata] {
        guard files.fileExists(atPath: directory.path) else { return [] }
        try rejectSymlink(directory)
        try rejectSymlink(notesDirectory)
        if files.fileExists(atPath: indexURL.path) {
            try rejectSymlink(indexURL)
            // A damaged or future-version index fails visibly. Rebuilding it would
            // discard explicit Shelf/Trash decisions, so recovery is a separate step.
            let index = try JSONDecoder().decode(NoteIndex.self, from: Data(contentsOf: indexURL))
            guard index.version == 1 else { throw NoteStoreError.invalidStore("unsupported index version \(index.version).") }
            var ids = Set<String>()
            for entry in index.notes {
                _ = try noteURL(entry.id)
                guard ids.insert(entry.id).inserted else { throw NoteStoreError.invalidStore("duplicate note IDs.") }
            }
            return index.notes
        }
        return try files.contentsOfDirectory(at: notesDirectory,
            includingPropertiesForKeys: [.creationDateKey, .contentModificationDateKey])
            .filter { $0.pathExtension == "md" }
            .sorted { $0.lastPathComponent < $1.lastPathComponent }
            .map { url in
                try rejectSymlink(url)
                let id = url.deletingPathExtension().lastPathComponent
                _ = try noteURL(id)
                let dates = try url.resourceValues(forKeys: [.creationDateKey, .contentModificationDateKey])
                return NoteMetadata(id: id,
                    createdAt: (dates.creationDate ?? dates.contentModificationDate ?? Date()).timeIntervalSince1970 * 1000,
                    updatedAt: (dates.contentModificationDate ?? dates.creationDate ?? Date()).timeIntervalSince1970 * 1000)
            }
    }

    private func writeIndex(_ entries: [NoteMetadata]) throws {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        try encoder.encode(NoteIndex(notes: entries)).write(to: indexURL, options: .atomic)
    }

    private func noteURL(_ id: String) throws -> URL {
        guard !id.isEmpty, id.count <= 64,
              id.unicodeScalars.allSatisfy({ CharacterSet.alphanumerics.contains($0) }) else {
            throw NoteStoreError.invalidStore("invalid note ID.")
        }
        return notesDirectory.appendingPathComponent(id + ".md")
    }

    private func rejectSymlink(_ url: URL) throws {
        let values = try url.resourceValues(forKeys: [.isSymbolicLinkKey])
        guard values.isSymbolicLink != true else {
            throw NoteStoreError.invalidStore("symbolic links are not supported in the spike’s store.")
        }
    }
}
