import Foundation

public enum NoteCategory: String, CaseIterable, Identifiable, Sendable {
    case today = "Today", yesterday = "Yesterday", past7 = "Past 7 Days"
    case shelf = "Shelf", archive = "Archive", forgotten = "Forgotten", trash = "Trash"
    public var id: String { rawValue }
}

public struct SidebarNoteGroup: Identifiable, Sendable {
    public let category: NoteCategory
    public let notes: [Note]
    public var id: NoteCategory { category }
}

public enum NoteGrouping {
    public static func category(_ note: Note, now: Date = Date(), calendar: Calendar = .current) -> NoteCategory {
        if note.metadata.trashedAt != nil { return .trash }
        if note.metadata.shelvedAt != nil { return .shelf }
        let today = calendar.startOfDay(for: now)
        let yesterday = calendar.date(byAdding: .day, value: -1, to: today)!
        let week = calendar.date(byAdding: .day, value: -6, to: today)!
        let date = Date(timeIntervalSince1970: note.timestamp / 1000)
        if date < week, note.content.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { return .forgotten }
        if date >= today { return .today }
        if date >= yesterday { return .yesterday }
        return date >= week ? .past7 : .archive
    }

    public static func groups(_ notes: [Note], collection: NoteCollection, now: Date = Date(),
                              calendar: Calendar = .current) -> [SidebarNoteGroup] {
        let grouped = Dictionary(grouping: notes.filter { collection.contains($0) }) {
            category($0, now: now, calendar: calendar)
        }
        return NoteCategory.allCases.compactMap { category in
            guard let values = grouped[category], !values.isEmpty else { return nil }
            return SidebarNoteGroup(category: category, notes: values.sorted {
                let a = orderingTime($0, category: category)
                let b = orderingTime($1, category: category)
                return a == b ? $0.id < $1.id : a > b
            })
        }
    }

    private static func orderingTime(_ note: Note, category: NoteCategory) -> Double {
        switch category {
        case .shelf: return note.metadata.shelvedAt ?? note.timestamp
        case .trash: return note.metadata.trashedAt ?? note.timestamp
        default: return note.timestamp
        }
    }
}

public enum NoteOrganizationAction: Sendable { case shelve, unshelve, trash, restore }
