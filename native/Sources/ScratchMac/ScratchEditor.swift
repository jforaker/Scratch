import AppKit
import SwiftUI

/// Keep the AppKit text storage alive when showing preview, preserving undo,
/// selection, and scroll position. Styling changes never replace its plain text.
struct ScratchEditor: NSViewRepresentable {
    var text: String
    var editable: Bool
    var visible: Bool
    var focusOnAppear: Bool
    var didFocus: () -> Void
    var interactionEnabled: Bool = true
    var findMatches: [NSRange] = []
    var activeFindMatch: NSRange? = nil
    var onFind: (() -> Void)? = nil
    @ObservedObject var preferences: EditorPreferences
    var onChange: (String) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(onChange: onChange) }

    func makeNSView(context: Context) -> ScratchScrollView {
        let scroll = ScratchScrollView()
        let editor = ScratchTextView(frame: .zero)
        editor.isRichText = false
        editor.importsGraphics = false
        editor.allowsUndo = true
        editor.isAutomaticQuoteSubstitutionEnabled = false
        editor.isAutomaticDashSubstitutionEnabled = false
        editor.isAutomaticSpellingCorrectionEnabled = false
        editor.isGrammarCheckingEnabled = false
        editor.isVerticallyResizable = true
        editor.isHorizontallyResizable = false
        editor.minSize = .zero
        editor.maxSize = NSSize(width: CGFloat.greatestFiniteMagnitude, height: CGFloat.greatestFiniteMagnitude)
        editor.textContainer?.widthTracksTextView = false
        editor.textContainer?.heightTracksTextView = false
        editor.textContainerInset = NSSize(width: EditorPreferences.horizontalInset, height: EditorPreferences.verticalInset)
        editor.string = text
        editor.delegate = context.coordinator
        editor.setAccessibilityLabel("Scratch text")
        scroll.documentView = editor
        scroll.hasVerticalScroller = true
        scroll.hasHorizontalScroller = false
        scroll.autohidesScrollers = true
        scroll.backgroundColor = .textBackgroundColor
        return scroll
    }

    func updateNSView(_ scroll: ScratchScrollView, context: Context) {
        context.coordinator.onChange = onChange
        let editor = scroll.documentView as! ScratchTextView
        editor.backgroundColor = preferences.personality.ground
        editor.textColor = ScratchTokens.ink.platform
        editor.insertionPointColor = preferences.personality.accent.platform
        editor.selectedTextAttributes = [.backgroundColor: preferences.personality.selection.platform,
                                         .foregroundColor: ScratchTokens.ink.platform]
        scroll.backgroundColor = preferences.personality.ground
        editor.isEditable = editable && interactionEnabled
        editor.onSpellCheckingChange = { preferences.spellChecking = $0 }
        editor.onFind = onFind
        let spellingChanged = editor.isContinuousSpellCheckingEnabled != preferences.spellChecking
        editor.isContinuousSpellCheckingEnabled = preferences.spellChecking
        if spellingChanged, preferences.spellChecking { editor.checkTextInDocument(nil) }
        if !preferences.spellChecking {
            editor.layoutManager?.removeTemporaryAttribute(.spellingState,
                forCharacterRange: NSRange(location: 0, length: editor.utf16Length))
        }
        scroll.maximumContentWidth = preferences.maximumWidth
        scroll.needsLayout = true
        // Replacing text here would reset the cursor and undo history on every save.
        if editor.string != text { editor.string = text }
        context.coordinator.applyStyle(to: editor, font: preferences.font.font(size: CGFloat(preferences.fontSize)),
                                       lineHeight: preferences.lineHeight)
        context.coordinator.applyFindHighlights(
            to: editor,
            matches: findMatches,
            activeMatch: activeFindMatch,
            matchColor: preferences.personality.selection.platform,
            activeColor: preferences.personality.accent.platform.withAlphaComponent(0.35),
            visible: visible
        )
        editor.isHidden = !visible
        if (!visible || !interactionEnabled), editor.window?.firstResponder === editor { editor.window?.makeFirstResponder(nil) }
        if visible, interactionEnabled, focusOnAppear {
            editor.requestFocus(didFocus)
        } else {
            editor.cancelFocusRequest()
        }
    }

    final class Coordinator: NSObject, NSTextViewDelegate {
        var onChange: (String) -> Void
        private var styledFont: NSFont?
        private var styledLineHeight: CGFloat?
        private var hasFindHighlights = false
        private var lastScrolledMatch: NSRange?
        init(onChange: @escaping (String) -> Void) { self.onChange = onChange }

        func applyStyle(to editor: NSTextView, font: NSFont, lineHeight: CGFloat) {
            guard styledFont != font || styledLineHeight != lineHeight else { return }
            styledFont = font
            styledLineHeight = lineHeight
            let paragraph = NSMutableParagraphStyle()
            paragraph.minimumLineHeight = lineHeight
            paragraph.maximumLineHeight = lineHeight
            let attributes: [NSAttributedString.Key: Any] = [
                .font: font, .foregroundColor: ScratchTokens.ink.platform, .paragraphStyle: paragraph,
            ]
            let selection = editor.selectedRanges
            editor.font = font
            editor.defaultParagraphStyle = paragraph
            editor.typingAttributes = attributes
            editor.textStorage?.addAttributes(attributes, range: NSRange(location: 0, length: editor.string.utf16.count))
            editor.selectedRanges = selection
        }

        func applyFindHighlights(to editor: ScratchTextView, matches: [NSRange], activeMatch: NSRange?,
                                 matchColor: NSColor, activeColor: NSColor, visible: Bool) {
            let length = editor.utf16Length
            if hasFindHighlights {
                editor.layoutManager?.removeTemporaryAttribute(.backgroundColor,
                    forCharacterRange: NSRange(location: 0, length: length))
                hasFindHighlights = false
            }
            guard !matches.isEmpty else {
                lastScrolledMatch = nil
                return
            }
            for range in matches where range.location >= 0 && NSMaxRange(range) <= length {
                editor.layoutManager?.addTemporaryAttribute(.backgroundColor, value: matchColor, forCharacterRange: range)
                hasFindHighlights = true
            }
            if let activeMatch, activeMatch.location >= 0, NSMaxRange(activeMatch) <= length {
                editor.layoutManager?.addTemporaryAttribute(.backgroundColor, value: activeColor, forCharacterRange: activeMatch)
                hasFindHighlights = true
                if visible, editor.window?.firstResponder !== editor, lastScrolledMatch != activeMatch {
                    lastScrolledMatch = activeMatch
                    editor.setSelectedRange(activeMatch)
                    editor.scrollRangeToVisible(activeMatch)
                }
            }
        }

        func textDidChange(_ notification: Notification) {
            guard let editor = notification.object as? NSTextView else { return }
            onChange(editor.string)
        }
    }
}

final class ScratchTextView: NSTextView {
    private var focusCompletion: (() -> Void)?
    private var focusScheduled = false

    func requestFocus(_ completion: @escaping () -> Void) {
        focusCompletion = completion
        scheduleFocus()
    }

    func cancelFocusRequest() { focusCompletion = nil }

    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        scheduleFocus()
    }

    private func scheduleFocus() {
        guard window != nil, focusCompletion != nil, !focusScheduled else { return }
        focusScheduled = true
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            self.focusScheduled = false
            guard let completion = self.focusCompletion, let window = self.window,
                  !self.isHidden, window.makeFirstResponder(self) else { return }
            self.focusCompletion = nil
            completion()
        }
    }

    var onSpellCheckingChange: ((Bool) -> Void)?
    var onFind: (() -> Void)?
    var utf16Length: Int { string.utf16.count }

    override func performKeyEquivalent(with event: NSEvent) -> Bool {
        let flags = event.modifierFlags.intersection(.deviceIndependentFlagsMask)
        if flags == .control, event.charactersIgnoringModifiers?.lowercased() == "f", let onFind {
            onFind()
            return true
        }
        return super.performKeyEquivalent(with: event)
    }

    override func toggleContinuousSpellChecking(_ sender: Any?) {
        onSpellCheckingChange?(!isContinuousSpellCheckingEnabled)
    }
}

final class ScratchScrollView: NSScrollView {
    var maximumContentWidth: CGFloat = 804

    override func layout() {
        super.layout()
        guard let editor = documentView as? NSTextView else { return }
        let available = contentSize.width
        let width = maximumContentWidth > 0
            ? min(available, maximumContentWidth + EditorPreferences.horizontalInset * 2) : available
        let height = max(contentSize.height, editor.frame.height)
        if editor.frame.size != NSSize(width: width, height: height) {
            editor.setFrameSize(NSSize(width: width, height: height))
        }
        editor.textContainer?.containerSize = NSSize(
            width: max(1, width - EditorPreferences.horizontalInset * 2), height: .greatestFiniteMagnitude)
    }
}
