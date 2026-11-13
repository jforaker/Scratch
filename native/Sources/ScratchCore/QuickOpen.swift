import Foundation

public struct QuickOpenResult: Identifiable, Equatable, Sendable {
    public enum Action: Equatable, Sendable {
        case open(String)
        case create(String)
    }
    public let action: Action
    public let title: String
    public let detail: String
    public let location: String
    public var id: String {
        switch action {
        case .open(let id): return "note:" + id
        case .create: return "command:new"
        }
    }
}

public enum QuickOpen {
    public static let resultLimit = 8

    public static func results(notes: [Note], query: String, now: Date = Date(),
                               calendar: Calendar = .current) -> [QuickOpenResult] {
        let trimmed = query.trimmingCharacters(in: .whitespacesAndNewlines)
        let fullQuery = trimmed.lowercased()
        let tokens = fullQuery.split(whereSeparator: \.isWhitespace).map(String.init)
        let matches = notes.filter { $0.metadata.trashedAt == nil }.compactMap { note -> (Note, Int)? in
            guard let score = score(note, tokens: tokens, query: fullQuery) else { return nil }
            return (note, score)
        }.sorted { a, b in
            if a.1 != b.1 { return a.1 < b.1 }
            if a.0.timestamp != b.0.timestamp { return a.0.timestamp > b.0.timestamp }
            return a.0.id < b.0.id
        }.prefix(resultLimit).map { note, _ in
            QuickOpenResult(action: .open(note.id), title: note.title, detail: note.snippet,
                            location: location(note, now: now, calendar: calendar))
        }
        let shown = shortened(trimmed, limit: 42)
        let content = String(String.UnicodeScalarView(trimmed.unicodeScalars.prefix(240)))
        return matches + [QuickOpenResult(action: .create(content),
            title: trimmed.isEmpty ? "New Scratch" : "New scratch \"\(shown)\"",
            detail: trimmed.isEmpty ? "Start a blank scratch" : "Start a scratch with this title",
            location: "")]
    }

    public static func nextIndex(_ index: Int, count: Int, delta: Int) -> Int {
        guard count > 0 else { return 0 }
        return ((index + delta) % count + count) % count
    }

    private static func score(_ note: Note, tokens: [String], query: String) -> Int? {
        if tokens.isEmpty { return 4 }
        let title = note.title.lowercased()
        let body = note.content.lowercased()
        guard tokens.allSatisfy({ title.contains($0) || body.contains($0) }) else { return nil }
        if title.hasPrefix(query) { return 0 }
        if title.contains(query) { return 1 }
        if tokens.allSatisfy({ title.contains($0) }) { return 2 }
        return 3
    }

    private static func location(_ note: Note, now: Date, calendar: Calendar) -> String {
        if note.metadata.shelvedAt != nil { return "Shelf" }
        let today = calendar.startOfDay(for: now)
        let date = Date(timeIntervalSince1970: note.timestamp / 1000)
        let yesterday = calendar.date(byAdding: .day, value: -1, to: today)!
        let week = calendar.date(byAdding: .day, value: -6, to: today)!
        if note.content.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty, date < week { return "Forgotten" }
        if date >= today { return "Today" }
        if date >= yesterday { return "Yesterday" }
        return date >= week ? "Past 7 Days" : "Archive"
    }

    static func shortened(_ text: String, limit: Int) -> String {
        guard text.unicodeScalars.count > limit else { return text }
        let prefix = String(String.UnicodeScalarView(text.unicodeScalars.prefix(limit - 3)))
        return prefix.trimmingCharacters(in: .whitespacesAndNewlines) + "..."
    }
}

extension Note {
    public var timestamp: Double { metadata.updatedAt > 0 ? metadata.updatedAt : metadata.createdAt }
    public var snippet: String {
        let lines = content.components(separatedBy: .newlines)
            .map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter { !$0.isEmpty }
        return QuickOpen.shortened(lines.dropFirst().joined(separator: " "), limit: 90)
    }
}
