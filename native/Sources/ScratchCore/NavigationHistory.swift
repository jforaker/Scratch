import Foundation

public enum NoteCollection: String, CaseIterable, Identifiable, Sendable {
    case scratches = "Scratches", shelf = "Shelf", trash = "Trash"
    public var id: String { rawValue }

    public func contains(_ note: Note) -> Bool {
        switch self {
        case .scratches: return note.metadata.trashedAt == nil && note.metadata.shelvedAt == nil
        case .shelf: return note.metadata.trashedAt == nil && note.metadata.shelvedAt != nil
        case .trash: return note.metadata.trashedAt != nil
        }
    }
}

public struct NavigationDestination: Equatable, Sendable {
    public let collection: NoteCollection
    public let noteID: String?
    public let category: NoteCategory?
    public init(collection: NoteCollection, noteID: String?, category: NoteCategory? = nil) {
        self.collection = collection
        self.noteID = noteID
        self.category = category
    }
}

public enum NavigationDirection: Sendable { case back, forward }

/// In-memory browsing history. Travelling never records a new visit or removes
/// unavailable entries: a restored note can become a destination again.
public struct NavigationHistory: Sendable {
    public private(set) var entries: [NavigationDestination] = []
    public private(set) var index: Int = -1
    public init() {}

    public mutating func record(_ destination: NavigationDestination) {
        if entries.indices.contains(index), entries[index] == destination { return }
        entries = Array(entries.prefix(index + 1))
        entries.append(destination)
        if entries.count > 50 { entries.removeFirst(entries.count - 50) }
        index = entries.count - 1
    }

    public func canTravel(_ direction: NavigationDirection,
                          isAvailable: (NavigationDestination) -> Bool) -> Bool {
        destinationIndex(direction, isAvailable: isAvailable) != nil
    }

    public mutating func travel(_ direction: NavigationDirection,
                                isAvailable: (NavigationDestination) -> Bool) -> NavigationDestination? {
        guard let next = destinationIndex(direction, isAvailable: isAvailable) else { return nil }
        index = next
        return entries[next]
    }

    private func destinationIndex(_ direction: NavigationDirection,
                                  isAvailable: (NavigationDestination) -> Bool) -> Int? {
        guard entries.indices.contains(index) else { return nil }
        let step = direction == .back ? -1 : 1
        var next = index + step
        while entries.indices.contains(next) {
            if entries[next] != entries[index], isAvailable(entries[next]) { return next }
            next += step
        }
        return nil
    }
}
