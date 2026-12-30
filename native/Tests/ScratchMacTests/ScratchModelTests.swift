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
        model.togglePreview()
        XCTAssertEqual(model.selectedNote?.content, "Second note")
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
        model.togglePreview()
        XCTAssertEqual(model.focusEditorID, secondID)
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
    func testQuickOpenFindsUnsavedDraftAndOpensShelfOutsideSidebarFilter() async throws {
        let (model, directory) = try browsingModel()
        defer { try? FileManager.default.removeItem(at: directory) }
        _ = await finishSaving(model)
        model.update(noteID: "a", text: "Milk draft\nFreshly typed content")
        model.query = "does not match anything"
        model.toggleQuickOpen()
        model.quickOpenQuery = "milk draft"
        XCTAssertEqual(model.quickOpenResults.first?.action, .open("a"))
        model.quickOpenQuery = "shelved"
        model.activateQuickOpenSelection()
        XCTAssertEqual(model.selection, "s")
        XCTAssertEqual(model.scope, .shelf)
        XCTAssertEqual(model.query, "")
        XCTAssertFalse(model.isQuickOpenVisible)
        XCTAssertEqual(model.focusEditorID, "s")
        _ = await finishSaving(model)
        XCTAssertEqual(try NoteStore(directory: directory).load().notes.first { $0.id == "a" }?.content, "Milk draft\nFreshly typed content")
    }

    @MainActor
    func testQuickOpenCreatesSeededNoteOnceAndPersistsBeforeShowingIt() async throws {
        let (model, directory) = try browsingModel()
        defer { try? FileManager.default.removeItem(at: directory) }
        _ = await finishSaving(model)
        let beforeCount = model.notes.count
        model.toggleQuickOpen()
        model.quickOpenQuery = " brand new idea "
        XCTAssertEqual(model.quickOpenResults.count, 1)
        model.activateQuickOpenSelection()
        model.activateQuickOpenSelection()
        _ = await finishSaving(model)
        XCTAssertEqual(model.notes.count, beforeCount + 1)
        XCTAssertEqual(model.selectedNote?.content, "brand new idea")
        XCTAssertEqual(model.scope, .scratches)
        XCTAssertFalse(model.isPreviewing)
        XCTAssertEqual(try NoteStore(directory: directory).load().notes.first { $0.id == model.selection }?.content, "brand new idea")
    }

    @MainActor
    func testHistoryRestoresCollectionAndBackClosesPaletteWithoutTravelling() async throws {
        let (model, directory) = try browsingModel()
        defer { try? FileManager.default.removeItem(at: directory) }
        _ = await finishSaving(model)
        model.openNote("a")
        model.openNote("s")
        let entries = model.history.entries
        model.toggleQuickOpen()
        model.goBack()
        XCTAssertFalse(model.isQuickOpenVisible)
        XCTAssertEqual(model.selection, "s")
        XCTAssertEqual(model.history.entries, entries)
        model.query = "hidden by search"
        model.goBack()
        XCTAssertEqual(model.selection, "a")
        XCTAssertEqual(model.scope, .scratches)
        XCTAssertEqual(model.query, "")
        model.goForward()
        XCTAssertEqual(model.selection, "s")
        XCTAssertEqual(model.scope, .shelf)
        XCTAssertEqual(model.history.entries, entries)
        model.goBack()
        model.openNote("b")
        XCTAssertFalse(model.canGoForward)
        model.scope = .trash
        XCTAssertEqual(model.selection, "t")
        model.openNote("a")
        model.goBack()
        XCTAssertEqual(model.scope, .trash)
        XCTAssertEqual(model.selection, "t")
        model.update(noteID: "t", text: "Must remain read-only")
        XCTAssertEqual(model.selectedNote?.content, "Trashed note")
    }

    @MainActor
    func testOrganizationUpdatesMembershipAndRetainsLatestSavedText() async throws {
        let (model, directory) = try browsingModel()
        defer { try? FileManager.default.removeItem(at: directory) }
        _ = await finishSaving(model)
        model.openNote("a")
        model.update(noteID: "a", text: "Latest draft")
        XCTAssertFalse(model.canOrganize)
        _ = await finishSaving(model)
        model.organizeNote("a", action: .shelve)
        _ = await finishSaving(model)
        XCTAssertNotEqual(model.selection, "a")
        model.scope = .shelf
        XCTAssertTrue(model.visibleNotes.contains { $0.id == "a" })
        model.organizeNote("a", action: .trash)
        _ = await finishSaving(model)
        XCTAssertFalse(model.quickOpenResults.contains { $0.action == .open("a") })
        model.scope = .trash
        XCTAssertTrue(model.visibleNotes.contains { $0.id == "a" })
        model.organizeNote("a", action: .restore)
        _ = await finishSaving(model)
        model.openNote("a")
        XCTAssertEqual(model.scope, .scratches)
        XCTAssertEqual(model.selectedNote?.content, "Latest draft")
        XCTAssertEqual(try NoteStore(directory: directory).load().notes.first { $0.id == "a" }?.content, "Latest draft")
    }

    @MainActor
    func testFailedOrganizationLeavesVisibleMembershipUnchanged() async throws {
        let (model, directory) = try browsingModel()
        defer { try? FileManager.default.removeItem(at: directory) }
        _ = await finishSaving(model)
        model.openNote("a")
        try Data("broken".utf8).write(to: directory.appendingPathComponent("index.json"))
        model.organizeNote("a", action: .trash)
        _ = await finishSaving(model)
        XCTAssertEqual(model.selection, "a")
        XCTAssertNil(model.selectedNote?.metadata.trashedAt)
        XCTAssertNotNil(model.issue)
        XCTAssertFalse(model.isBusy)
    }

    @MainActor
    func testLibraryDestinationsParticipateInHistoryAndOpenNotes() async throws {
        let (model, directory) = try browsingModel()
        defer { try? FileManager.default.removeItem(at: directory) }
        _ = await finishSaving(model)
        model.openNote("a")
        model.showLibrary(.shelf)
        XCTAssertEqual(model.libraryCategory, .shelf)
        XCTAssertNil(model.selectedNote)
        model.selectSidebarNote(try XCTUnwrap(model.notes.first { $0.id == "s" }))
        XCTAssertNil(model.libraryCategory)
        XCTAssertEqual(model.selection, "s")
        model.goBack()
        XCTAssertEqual(model.libraryCategory, .shelf)
        model.goBack()
        XCTAssertEqual(model.selection, "a")
        XCTAssertNil(model.libraryCategory)
        model.goForward()
        XCTAssertEqual(model.libraryCategory, .shelf)
        model.showLibrary(.trash)
        XCTAssertFalse(model.canGoForward)
        model.returnFromLibrary()
        XCTAssertEqual(model.libraryCategory, .shelf)
    }

    @MainActor
    func testFindMatchesCurrentScratchStepsWithWrapAndClosesOnNavigation() async throws {
        let (model, directory) = try browsingModel()
        defer { try? FileManager.default.removeItem(at: directory) }
        _ = await finishSaving(model)
        model.openNote("a")
        model.update(noteID: "a", text: "One fish two fish\nRed fish blue")
        model.openFind()
        XCTAssertTrue(model.isFindVisible)
        XCTAssertEqual(model.findFocusToken, 1)
        model.findQuery = "fish"
        XCTAssertEqual(model.findMatches.count, 3)
        XCTAssertEqual(model.activeFindIndex, 0)
        model.stepFind(by: 1)
        XCTAssertEqual(model.activeFindIndex, 1)
        model.stepFind(by: 1)
        XCTAssertEqual(model.activeFindIndex, 2)
        model.stepFind(by: 1)
        XCTAssertEqual(model.activeFindIndex, 0)
        model.stepFind(by: -1)
        XCTAssertEqual(model.activeFindIndex, 2)
        model.closeFind()
        XCTAssertFalse(model.isFindVisible)
        XCTAssertEqual(model.focusEditorID, "a")

        model.openFind()
        XCTAssertTrue(model.isFindVisible)
        model.openNote("b")
        XCTAssertFalse(model.isFindVisible)
        _ = await finishSaving(model)
    }

    @MainActor
    private func browsingModel() throws -> (ScratchModel, URL) {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent("ScratchBrowsingTests-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: directory.appendingPathComponent("notes"), withIntermediateDirectories: true)
        let contents = ["a": "Alpha\nFirst note", "b": "Beta\nSecond note", "s": "Shelved idea", "t": "Trashed note"]
        var entries: [[String: Any]] = []
        for (id, content) in contents {
            try content.write(to: directory.appendingPathComponent("notes/\(id).md"), atomically: true, encoding: .utf8)
            var entry: [String: Any] = ["id": id, "createdAt": 1000, "updatedAt": id == "b" ? 2000 : 1000]
            if id == "s" { entry["shelvedAt"] = 1000 }
            if id == "t" { entry["trashedAt"] = 1000 }
            entries.append(entry)
        }
        try JSONSerialization.data(withJSONObject: ["version": 1, "notes": entries])
            .write(to: directory.appendingPathComponent("index.json"))
        return (ScratchModel(directory: directory), directory)
    }

    @MainActor
    private func finishSaving(_ model: ScratchModel) async -> Bool {
        await withCheckedContinuation { continuation in
            model.finishSaving { continuation.resume(returning: $0) }
        }
    }
}
