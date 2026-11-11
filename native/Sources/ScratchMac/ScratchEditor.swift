import AppKit
import SwiftUI

/// The first native editor slice. Keep this AppKit boundary when porting the
/// existing editor's typography, spelling, and width controls in the next pass.
struct ScratchEditor: NSViewRepresentable {
    var text: String
    var editable: Bool
    var focusOnAppear: Bool
    var didFocus: () -> Void
    var onChange: (String) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(onChange: onChange) }

    func makeNSView(context: Context) -> NSScrollView {
        let scroll = NSTextView.scrollableTextView()
        let editor = scroll.documentView as! NSTextView
        editor.isRichText = false
        editor.importsGraphics = false
        editor.allowsUndo = true
        editor.isAutomaticQuoteSubstitutionEnabled = false
        editor.isAutomaticDashSubstitutionEnabled = false
        editor.font = .monospacedSystemFont(ofSize: 16, weight: .regular)
        editor.textColor = .textColor
        editor.backgroundColor = .textBackgroundColor
        editor.textContainerInset = NSSize(width: 32, height: 24)
        editor.isEditable = editable
        editor.string = text
        editor.delegate = context.coordinator
        editor.setAccessibilityLabel("Scratch text")
        scroll.hasHorizontalScroller = false
        if focusOnAppear {
            DispatchQueue.main.async {
                editor.window?.makeFirstResponder(editor)
                didFocus()
            }
        }
        return scroll
    }

    func updateNSView(_ scroll: NSScrollView, context: Context) {
        context.coordinator.onChange = onChange
        let editor = scroll.documentView as! NSTextView
        editor.isEditable = editable
        // Avoid replacing the text storage while typing: it resets cursor and undo.
        if editor.string != text { editor.string = text }
    }

    final class Coordinator: NSObject, NSTextViewDelegate {
        var onChange: (String) -> Void
        init(onChange: @escaping (String) -> Void) { self.onChange = onChange }
        func textDidChange(_ notification: Notification) {
            guard let editor = notification.object as? NSTextView else { return }
            onChange(editor.string)
        }
    }
}
