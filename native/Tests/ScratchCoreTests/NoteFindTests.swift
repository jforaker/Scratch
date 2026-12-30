import Foundation
import XCTest
@testable import ScratchCore

final class NoteFindTests: XCTestCase {
    func testMatchRangesFindsCaseInsensitiveNonOverlappingUTF16Ranges() {
        let text = "Hello 👋 hello\nHELLOworld"
        let ranges = NoteFind.matchRanges(in: text, query: "hello")
        XCTAssertEqual(ranges.count, 3)
        let ns = text as NSString
        XCTAssertEqual(ranges.map { ns.substring(with: $0) }, ["Hello", "hello", "HELLO"])
        // "👋" is 2 UTF-16 code units, so second "hello" starts after "Hello 👋 " (6 + 2 + 1 = 9)
        XCTAssertEqual(ranges[1].location, 9)

        XCTAssertEqual(NoteFind.matchRanges(in: "aaaa", query: "aa"), [
            NSRange(location: 0, length: 2),
            NSRange(location: 2, length: 2),
        ])
        XCTAssertTrue(NoteFind.matchRanges(in: text, query: "").isEmpty)
        XCTAssertTrue(NoteFind.matchRanges(in: "", query: "hello").isEmpty)
    }

    func testNextIndexWrapsForwardAndBackward() {
        XCTAssertEqual(NoteFind.nextIndex(0, count: 3, delta: 1), 1)
        XCTAssertEqual(NoteFind.nextIndex(2, count: 3, delta: 1), 0)
        XCTAssertEqual(NoteFind.nextIndex(0, count: 3, delta: -1), 2)
        XCTAssertEqual(NoteFind.nextIndex(0, count: 0, delta: 1), 0)
    }
}
