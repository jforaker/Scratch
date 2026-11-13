import XCTest
@testable import ScratchCore

final class NavigationHistoryTests: XCTestCase {
    private func place(_ id: String) -> NavigationDestination { .init(collection: .scratches, noteID: id) }

    func testBackForwardAndSameVisitPreserveForwardTail() {
        var history = NavigationHistory()
        history.record(place("a")); history.record(place("b")); history.record(place("c"))
        XCTAssertEqual(history.travel(.back, isAvailable: { _ in true }), place("b"))
        history.record(place("b"))
        XCTAssertEqual(history.travel(.forward, isAvailable: { _ in true }), place("c"))
        XCTAssertNil(history.travel(.forward, isAvailable: { _ in true }))
    }

    func testDifferentVisitAfterBackDropsForwardTail() {
        var history = NavigationHistory()
        history.record(place("a")); history.record(place("b")); history.record(place("c"))
        _ = history.travel(.back, isAvailable: { _ in true })
        history.record(place("d"))
        XCTAssertEqual(history.entries, [place("a"), place("b"), place("d")])
        XCTAssertFalse(history.canTravel(.forward, isAvailable: { _ in true }))
    }

    func testSkipsUnavailableAndDuplicateDestinationsWithoutDeletingEntries() {
        var history = NavigationHistory()
        for id in ["a", "b", "c", "d"] { history.record(place(id)) }
        XCTAssertEqual(history.travel(.back, isAvailable: { $0.noteID == "a" }), place("a"))
        XCTAssertEqual(history.entries.count, 4)
        XCTAssertEqual(history.travel(.forward, isAvailable: { _ in true }), place("b"))
        var duplicate = NavigationHistory()
        for id in ["a", "b", "a"] { duplicate.record(place(id)) }
        XCTAssertNil(duplicate.travel(.back, isAvailable: { $0.noteID != "b" }))
    }

    func testHistoryRetainsOnlyFiftyVisitsAndIncludesEmptyCollections() {
        var history = NavigationHistory()
        for id in 0..<55 { history.record(place("n\(id)")) }
        XCTAssertEqual(history.entries.count, 50)
        XCTAssertEqual(history.entries.first, place("n5"))
        let emptyShelf = NavigationDestination(collection: .shelf, noteID: nil)
        history.record(emptyShelf)
        XCTAssertEqual(history.travel(.back, isAvailable: { _ in true }), place("n54"))
        XCTAssertEqual(history.travel(.forward, isAvailable: { _ in true }), emptyShelf)
    }
}
