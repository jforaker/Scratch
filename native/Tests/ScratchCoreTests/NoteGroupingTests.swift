import Foundation
import XCTest
@testable import ScratchCore

final class NoteGroupingTests: XCTestCase {
    private var calendar: Calendar {
        var value = Calendar(identifier: .gregorian)
        value.timeZone = TimeZone(identifier: "America/Los_Angeles")!
        return value
    }
    private var now: Date { calendar.date(from: DateComponents(year: 2026, month: 11, day: 2, hour: 12))! }
    private func note(_ id: String, daysAgo: Int, content: String = "Text", shelf: Double? = nil, trash: Double? = nil) -> Note {
        let time = calendar.date(byAdding: .day, value: -daysAgo, to: calendar.startOfDay(for: now))!.timeIntervalSince1970 * 1000
        return Note(metadata: NoteMetadata(id: id, createdAt: time, updatedAt: time, shelvedAt: shelf, trashedAt: trash), content: content)
    }

    func testCalendarBucketsIncludingDSTAndForgottenBlanks() {
        let notes = [note("today", daysAgo: 0), note("yesterday", daysAgo: 1), note("week", daysAgo: 6),
                     note("archive", daysAgo: 7), note("blank", daysAgo: 7, content: " \n")]
        let groups = NoteGrouping.groups(notes, collection: .scratches, now: now, calendar: calendar)
        XCTAssertEqual(groups.map(\.category), [.today, .yesterday, .past7, .archive, .forgotten])
        XCTAssertEqual(groups.map { $0.notes.count }, [1, 1, 1, 1, 1])
        let tomorrow = calendar.date(byAdding: .day, value: 1, to: now)!
        XCTAssertEqual(NoteGrouping.category(notes[0], now: tomorrow, calendar: calendar), .yesterday)
    }

    func testMembershipOverridesDateAndMembershipTimesSortCollections() {
        let notes = [note("olderShelf", daysAgo: 0, shelf: 100), note("newerShelf", daysAgo: 7, shelf: 200),
                     note("trash", daysAgo: 0, shelf: 300, trash: 400)]
        XCTAssertTrue(NoteGrouping.groups(notes, collection: .scratches, now: now).isEmpty)
        XCTAssertEqual(NoteGrouping.groups(notes, collection: .shelf, now: now)[0].notes.map(\.id), ["newerShelf", "olderShelf"])
        XCTAssertEqual(NoteGrouping.category(notes[2], now: now), .trash)
    }

    func testOrganizationRoundTripChangesOnlyMetadataAndSurvivesReopen() throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let store = NoteStore(directory: directory)
        let note = try store.create(content: "# Keep this text\n👋")
        let url = directory.appendingPathComponent("notes/\(note.id).md")
        let bytes = try Data(contentsOf: url)
        let fileDate = try url.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate
        let shelf = try store.organize(id: note.id, action: .shelve, at: now)
        XCTAssertNotNil(shelf.shelvedAt)
        XCTAssertEqual(shelf.updatedAt, note.metadata.updatedAt)
        let trash = try store.organize(id: note.id, action: .trash, at: now)
        XCTAssertNil(trash.shelvedAt)
        XCTAssertNotNil(trash.trashedAt)
        XCTAssertThrowsError(try store.organize(id: note.id, action: .shelve))
        _ = try store.organize(id: note.id, action: .restore)
        XCTAssertEqual(try NoteStore(directory: directory).load().notes, [note])
        XCTAssertEqual(try Data(contentsOf: url), bytes)
        XCTAssertEqual(try url.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate, fileDate)
        _ = try store.organize(id: note.id, action: .shelve)
        _ = try store.organize(id: note.id, action: .unshelve)
        XCTAssertEqual(try store.load().notes, [note])
    }
}
