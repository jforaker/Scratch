import AppKit
import XCTest
@testable import ScratchMac

final class EditorTests: XCTestCase {
    @MainActor
    func testFocusRequestSurvivesAttachmentToWindow() async {
        _ = NSApplication.shared
        let editor = ScratchTextView(frame: NSRect(x: 0, y: 0, width: 500, height: 300))
        let focused = expectation(description: "Focus deferred until editor is attached")
        editor.requestFocus { focused.fulfill() }
        XCTAssertNil(editor.window)
        let window = NSWindow(contentRect: editor.frame, styleMask: .titled, backing: .buffered, defer: false)
        window.contentView = editor
        await fulfillment(of: [focused], timeout: 2)
        XCTAssertTrue(window.firstResponder === editor)
        window.contentView = nil
    }

    @MainActor
    func testFontChoicesLoadAndPreferencesPersistButSpellingResets() throws {
        let suite = "ScratchEditorTests-\(UUID().uuidString)"
        let defaults = try XCTUnwrap(UserDefaults(suiteName: suite))
        defer { defaults.removePersistentDomain(forName: suite) }
        let preferences = EditorPreferences(defaults: defaults)
        XCTAssertEqual(preferences.font, .system)
        XCTAssertEqual(preferences.fontSize, 15)
        for choice in EditorFont.allCases {
            if let expected = choice.postScriptName { XCTAssertEqual(choice.font(size: 15).fontName, expected) }
        }
        preferences.font = .quattro
        preferences.fontSize = 18
        preferences.changeFontSize(by: 1)
        XCTAssertEqual(preferences.fontSize, 18)
        preferences.readableWidthEnabled = false
        preferences.spellChecking = true
        let reopened = EditorPreferences(defaults: defaults)
        XCTAssertEqual(reopened.font, .quattro)
        XCTAssertEqual(reopened.fontSize, 18)
        XCTAssertFalse(reopened.readableWidthEnabled)
        XCTAssertFalse(reopened.spellChecking)
        defaults.set("Unknown font", forKey: "editor.font")
        defaults.set(100, forKey: "editor.fontSize")
        let invalid = EditorPreferences(defaults: defaults)
        XCTAssertEqual(invalid.font, .system)
        XCTAssertEqual(invalid.fontSize, 15)
    }

    @MainActor
    func testChangingTypographyPreservesUnicodeTextAndSelection() {
        _ = NSApplication.shared
        let editor = ScratchTextView(frame: NSRect(x: 0, y: 0, width: 800, height: 500))
        editor.string = "A scratch 👋\nCafé and 日本語\n"
        let original = editor.string
        let selection = NSRange(location: 10, length: 2)
        editor.setSelectedRange(selection)
        let coordinator = ScratchEditor.Coordinator(onChange: { _ in XCTFail("Styling must not edit note content") })
        editor.delegate = coordinator
        coordinator.applyStyle(to: editor, font: .systemFont(ofSize: 18), lineHeight: 30)
        XCTAssertEqual(editor.string, original)
        XCTAssertEqual(editor.selectedRange(), selection)
        XCTAssertEqual(editor.font?.pointSize, 18)
        XCTAssertEqual(editor.defaultParagraphStyle?.maximumLineHeight, 30)
        coordinator.applyStyle(to: editor, font: .monospacedSystemFont(ofSize: 12, weight: .regular), lineHeight: 20)
        XCTAssertEqual(editor.string, original)
        XCTAssertEqual(editor.selectedRange(), selection)
    }

    @MainActor
    func testNativeSpellingMenuReportsChangesToSharedState() {
        _ = NSApplication.shared
        let editor = ScratchTextView()
        var reported: Bool?
        editor.onSpellCheckingChange = { reported = $0 }
        editor.isContinuousSpellCheckingEnabled = false
        editor.toggleContinuousSpellChecking(nil)
        XCTAssertEqual(reported, true)
        editor.isContinuousSpellCheckingEnabled = true
        editor.toggleContinuousSpellChecking(nil)
        XCTAssertEqual(reported, false)
    }

    @MainActor
    func testReadableWidthExpandsAndContractsWithWindow() {
        _ = NSApplication.shared
        let scroll = ScratchScrollView(frame: NSRect(x: 0, y: 0, width: 1400, height: 600))
        let editor = ScratchTextView(frame: scroll.bounds)
        editor.textContainerInset = NSSize(width: 48, height: 32)
        editor.textContainer?.widthTracksTextView = false
        scroll.documentView = editor
        scroll.maximumContentWidth = 804
        scroll.layout()
        XCTAssertEqual(editor.textContainer?.containerSize.width, 804)
        scroll.maximumContentWidth = 0
        scroll.layout()
        XCTAssertGreaterThan(editor.textContainer?.containerSize.width ?? 0, 804)
        scroll.setFrameSize(NSSize(width: 500, height: 600))
        scroll.layout()
        XCTAssertLessThanOrEqual(editor.frame.width, 500)
        XCTAssertLessThanOrEqual(editor.textContainer?.containerSize.width ?? 0, 404)
    }

    @MainActor
    func testControlFTriggersFindEquivalentAndHighlightsMatchesWithoutMutatingText() throws {
        _ = NSApplication.shared
        let editor = ScratchTextView(frame: NSRect(x: 0, y: 0, width: 500, height: 300))
        editor.string = "Alpha beta alpha"
        var findTriggered = 0
        editor.onFind = { findTriggered += 1 }
        let event = try XCTUnwrap(NSEvent.keyEvent(
            with: .keyDown,
            location: .zero,
            modifierFlags: .control,
            timestamp: 0,
            windowNumber: 0,
            context: nil,
            characters: "f",
            charactersIgnoringModifiers: "f",
            isARepeat: false,
            keyCode: 3
        ))
        XCTAssertTrue(editor.performKeyEquivalent(with: event))
        XCTAssertEqual(findTriggered, 1)

        let coordinator = ScratchEditor.Coordinator(onChange: { _ in XCTFail("Highlighting must not edit text") })
        let matches = [NSRange(location: 0, length: 5), NSRange(location: 11, length: 5)]
        coordinator.applyFindHighlights(
            to: editor,
            matches: matches,
            activeMatch: matches[1],
            matchColor: .systemYellow,
            activeColor: .systemOrange,
            visible: true
        )
        XCTAssertEqual(editor.string, "Alpha beta alpha")
        XCTAssertEqual(editor.selectedRange(), matches[1])
        let activeHighlight = editor.layoutManager?.temporaryAttribute(.backgroundColor, atCharacterIndex: 11, effectiveRange: nil) as? NSColor
        XCTAssertEqual(activeHighlight, .systemOrange)
        coordinator.applyFindHighlights(
            to: editor,
            matches: [],
            activeMatch: nil,
            matchColor: .systemYellow,
            activeColor: .systemOrange,
            visible: true
        )
        let cleared = editor.layoutManager?.temporaryAttribute(.backgroundColor, atCharacterIndex: 11, effectiveRange: nil)
        XCTAssertNil(cleared)
    }
}
