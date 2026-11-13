import Foundation
import XCTest
@testable import ScratchCore

final class NoteStoreTests: XCTestCase {
    private var root: URL!
    private var destination: URL { root.appendingPathComponent("native") }
    private var source: URL { root.appendingPathComponent("ScratchPad") }

    override func setUpWithError() throws {
        root = FileManager.default.temporaryDirectory.appendingPathComponent("ScratchStoreTests-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
    }

    override func tearDownWithError() throws { try FileManager.default.removeItem(at: root) }

    func testLoadingFreshStoreDoesNotCreateItOrPreventImport() throws {
        XCTAssertTrue(try NoteStore(directory: destination).load().notes.isEmpty)
        XCTAssertFalse(FileManager.default.fileExists(atPath: destination.path))
    }

    func testCreateEditAndReopenPreservesUnicodeAndTimestamps() throws {
        let store = NoteStore(directory: destination)
        var note = try store.create()
        let createdAt = note.metadata.createdAt
        note.content = "# A scratch 👋\n\nCafé, 日本語, and **Markdown**.\n"
        note.metadata.updatedAt = createdAt + 500
        try store.save(note)

        let reopened = try NoteStore(directory: destination).load().notes
        XCTAssertEqual(reopened, [note])
        XCTAssertEqual(reopened.first?.metadata.createdAt, createdAt)
        XCTAssertEqual(try String(contentsOf: destination.appendingPathComponent("notes/\(note.id).md"), encoding: .utf8), note.content)
    }

    func testImportedStoreKeepsShelfTrashAndLegacyMetadataAndNeverWritesSource() throws {
        try makeSource(index: """
        {"version":1,"notes":[
          {"id":"active1","createdAt":1000,"updatedAt":2000,"shelvedAt":null,"trashedAt":null},
          {"id":"shelf1","createdAt":1000,"updatedAt":2000,"savedForLaterAt":"2026-01-02T03:04:05.000Z"},
          {"id":"trash1","createdAt":1000,"updatedAt":2000,"trashedAt":3000}
        ]}
        """, notes: ["active1": "First", "shelf1": "Keep me", "trash1": "Trashed"])
        let originalIndex = try Data(contentsOf: source.appendingPathComponent("index.json"))
        let store = NoteStore(directory: destination)
        let imported = try store.importCopy(from: source)
        XCTAssertEqual(imported.notes.count, 3)
        XCTAssertNotNil(imported.notes.first { $0.id == "shelf1" }?.metadata.shelvedAt)
        XCTAssertEqual(imported.notes.first { $0.id == "trash1" }?.metadata.trashedAt, 3000)

        var edited = try XCTUnwrap(imported.notes.first { $0.id == "active1" })
        edited.content = "Edited natively"
        try store.save(edited)
        let reopened = try NoteStore(directory: destination).load().notes
        XCTAssertEqual(reopened.first { $0.id == "shelf1" }?.metadata, imported.notes.first { $0.id == "shelf1" }?.metadata)
        XCTAssertEqual(reopened.first { $0.id == "trash1" }?.metadata, imported.notes.first { $0.id == "trash1" }?.metadata)
        XCTAssertEqual(try Data(contentsOf: source.appendingPathComponent("index.json")), originalIndex)
        XCTAssertEqual(try String(contentsOf: source.appendingPathComponent("notes/active1.md"), encoding: .utf8), "First")
    }

    func testImportCannotOverwriteAnExistingNativeStore() throws {
        let store = NoteStore(directory: destination)
        var note = try store.create()
        note.content = "Do not overwrite"
        try store.save(note)
        try makeSource(index: "{\"version\":1,\"notes\":[]}", notes: [:])
        _ = try store.importCopy(from: source)
        XCTAssertEqual(try store.load().notes, [note])
    }

    func testImportMergesWithNewNativeNoteAndCanBeRepeated() throws {
        let store = NoteStore(directory: destination)
        var local = try store.create()
        local.content = "My new native note"
        try store.save(local)
        try makeSource(index: """
        {"version":1,"notes":[{"id":"old1","createdAt":1,"updatedAt":2,"shelvedAt":3}]}
        """, notes: ["old1": "My older note"])
        _ = try store.importCopy(from: source)
        let merged = try store.importCopy(from: source)
        XCTAssertEqual(merged.notes.count, 2)
        XCTAssertEqual(merged.notes.first { $0.id == local.id }, local)
        try makeSource(index: """
        {"version":1,"notes":[{"id":"\(local.id)","createdAt":1,"updatedAt":2}]}
        """, notes: [local.id: "Conflicting old copy"])
        let collision = try store.importCopy(from: source)
        XCTAssertEqual(collision.notes.first { $0.id == local.id }, local)

        XCTAssertEqual(merged.notes.first { $0.id == "old1" }?.content, "My older note")
        XCTAssertEqual(merged.notes.first { $0.id == "old1" }?.metadata.shelvedAt, 3)
        XCTAssertEqual(try String(contentsOf: source.appendingPathComponent("notes/old1.md"), encoding: .utf8), "My older note")
    }

    func testImportRejectsUnrelatedFolderWithoutCreatingDestination() throws {
        try FileManager.default.createDirectory(at: source, withIntermediateDirectories: true)
        XCTAssertThrowsError(try NoteStore(directory: destination).importCopy(from: source))
        XCTAssertFalse(FileManager.default.fileExists(atPath: destination.path))
    }

    func testCorruptSourceDoesNotPublishPartialImport() throws {
        try makeSource(index: "broken JSON", notes: ["a1": "Keep original"])
        XCTAssertThrowsError(try NoteStore(directory: destination).importCopy(from: source))
        XCTAssertFalse(FileManager.default.fileExists(atPath: destination.path))
        XCTAssertEqual(try String(contentsOf: source.appendingPathComponent("notes/a1.md"), encoding: .utf8), "Keep original")
        XCTAssertFalse(try FileManager.default.contentsOfDirectory(atPath: root.path).contains { $0.hasPrefix(".scratch-import-") })
    }

    func testMissingIndexLoadsMarkdownWithoutWritingSource() throws {
        try makeSource(index: nil, notes: ["a1": "Recovered note"])
        let store = NoteStore(directory: destination)
        let imported = try store.importCopy(from: source)
        XCTAssertEqual(imported.notes.map(\.content), ["Recovered note"])
        var note = try XCTUnwrap(imported.notes.first)
        note.content = "Saved recovery"
        try store.save(note)
        XCTAssertEqual(try store.load().notes, [note])
        XCTAssertFalse(FileManager.default.fileExists(atPath: source.appendingPathComponent("index.json").path))
    }

    func testMissingFileMetadataSurvivesSavingAnotherNote() throws {
        try makeSource(index: """
        {"version":1,"notes":[
          {"id":"a1","createdAt":1000,"updatedAt":2000},
          {"id":"missing1","createdAt":1000,"updatedAt":2000,"shelvedAt":3000}
        ]}
        """, notes: ["a1": "Existing"])
        let store = NoteStore(directory: destination)
        let imported = try store.importCopy(from: source)
        XCTAssertEqual(imported.missingIDs, ["missing1"])
        var note = try XCTUnwrap(imported.notes.first)
        note.content = "Changed"
        try store.save(note)
        let rawIndex = try Data(contentsOf: destination.appendingPathComponent("index.json"))
        let json = try XCTUnwrap(JSONSerialization.jsonObject(with: rawIndex) as? [String: Any])
        let entries = try XCTUnwrap(json["notes"] as? [[String: Any]])
        XCTAssertEqual(entries.count, 2)
        XCTAssertEqual(entries.first { $0["id"] as? String == "missing1" }?["shelvedAt"] as? Double, 3000)
    }

    func testDamagedIndexBlocksSaveRatherThanRebuildingAndLosingMetadata() throws {
        let store = NoteStore(directory: destination)
        var note = try store.create()
        note.content = "Draft"
        try "broken".write(to: destination.appendingPathComponent("index.json"), atomically: true, encoding: .utf8)
        XCTAssertThrowsError(try store.save(note))
        XCTAssertEqual(try String(contentsOf: destination.appendingPathComponent("notes/\(note.id).md"), encoding: .utf8), "")
    }

    func testFutureIndexVersionAndDuplicateOrUnsafeIDsAreRejected() throws {
        let invalidIndexes = [
            "{\"version\":2,\"notes\":[]}",
            "{\"version\":1,\"notes\":[{\"id\":\"../escape\",\"createdAt\":1,\"updatedAt\":2}]}",
            "{\"version\":1,\"notes\":[{\"id\":\"a\",\"createdAt\":1,\"updatedAt\":2},{\"id\":\"a\",\"createdAt\":1,\"updatedAt\":2}]}"
        ]
        for index in invalidIndexes {
            try makeSource(index: index, notes: [:])
            XCTAssertThrowsError(try NoteStore(directory: source).load())
        }
    }

    func testImportRejectsSymlinkedNotesThatCouldWriteBackToOriginal() throws {
        try makeSource(index: "{\"version\":1,\"notes\":[{\"id\":\"a1\",\"createdAt\":1,\"updatedAt\":2}]}", notes: [:])
        let original = root.appendingPathComponent("original.md")
        try "Original".write(to: original, atomically: true, encoding: .utf8)
        try FileManager.default.createSymbolicLink(at: source.appendingPathComponent("notes/a1.md"), withDestinationURL: original)
        XCTAssertThrowsError(try NoteStore(directory: destination).importCopy(from: source))
        XCTAssertFalse(FileManager.default.fileExists(atPath: destination.path))
        XCTAssertEqual(try String(contentsOf: original, encoding: .utf8), "Original")
    }

    func testImportCannotStageInsideItsOwnSource() throws {
        try makeSource(index: "{\"version\":1,\"notes\":[]}", notes: [:])
        XCTAssertThrowsError(try NoteStore(directory: source.appendingPathComponent("nested")).importCopy(from: source))
    }

    private func makeSource(index: String?, notes: [String: String]) throws {
        try FileManager.default.createDirectory(at: source.appendingPathComponent("notes"), withIntermediateDirectories: true)
        if let index { try index.write(to: source.appendingPathComponent("index.json"), atomically: true, encoding: .utf8) }
        for (id, text) in notes {
            try text.write(to: source.appendingPathComponent("notes/\(id).md"), atomically: true, encoding: .utf8)
        }
    }
}
