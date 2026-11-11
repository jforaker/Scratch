import Foundation
import XCTest
@testable import ScratchMac
import ScratchCore

final class ScratchModelTests: XCTestCase {
    @MainActor
    func testQueuedEditsStayWithTheirNoteAndLastDraftSurvivesReopen() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent("ScratchModelTests-\(UUID().uuidString)")
        defer { try? FileManager.default.removeItem(at: directory) }
        let model = ScratchModel(directory: directory)
        _ = await finishSaving(model)
        model.create()
        _ = await finishSaving(model)
        let firstID = try XCTUnwrap(model.selection)
        model.update(noteID: firstID, text: "First draft")
        model.create()
        _ = await finishSaving(model)
        let secondID = try XCTUnwrap(model.selection)
        model.update(noteID: secondID, text: "Second note")
        for revision in 0..<25 {
            model.update(noteID: firstID, text: "First note revision \(revision)")
        }
        let saved = await finishSaving(model)
        XCTAssertTrue(saved)
        XCTAssertTrue(model.dirtyNotes.isEmpty)
        XCTAssertEqual(model.pendingSaves, 0)
        let reopened = try NoteStore(directory: directory).load().notes
        XCTAssertEqual(reopened.first { $0.id == firstID }?.content, "First note revision 24")
        XCTAssertEqual(reopened.first { $0.id == secondID }?.content, "Second note")
    }

    @MainActor
    func testFailedSaveKeepsDraftAndBlocksQuitUntilRetrySucceeds() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent("ScratchModelTests-\(UUID().uuidString)")
        defer { try? FileManager.default.removeItem(at: directory) }
        let model = ScratchModel(directory: directory)
        _ = await finishSaving(model)
        model.create()
        _ = await finishSaving(model)
        let id = try XCTUnwrap(model.selection)
        let indexURL = directory.appendingPathComponent("index.json")
        let originalIndex = try Data(contentsOf: indexURL)
        try Data("damaged".utf8).write(to: indexURL)
        model.update(noteID: id, text: "Do not lose this draft")
        let failed = await finishSaving(model)
        XCTAssertFalse(failed)
        XCTAssertEqual(model.dirtyNotes[id]?.content, "Do not lose this draft")
        XCTAssertNotNil(model.saveIssue)
        try originalIndex.write(to: indexURL, options: .atomic)
        let recovered = await finishSaving(model)
        XCTAssertTrue(recovered)
        XCTAssertTrue(model.dirtyNotes.isEmpty)
        XCTAssertNil(model.saveIssue)
        XCTAssertEqual(try NoteStore(directory: directory).load().notes.first?.content, "Do not lose this draft")
    }

    @MainActor
    private func finishSaving(_ model: ScratchModel) async -> Bool {
        await withCheckedContinuation { continuation in
            model.finishSaving { continuation.resume(returning: $0) }
        }
    }
}
