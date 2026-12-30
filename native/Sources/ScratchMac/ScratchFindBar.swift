import AppKit
import SwiftUI

struct ScratchFindBar: View {
    @ObservedObject var model: ScratchModel
    @ObservedObject var preferences: EditorPreferences

    var body: some View {
        let matches = model.findMatches
        VStack(spacing: 0) {
            HStack(spacing: 10) {
                HStack(spacing: 6) {
                    Image(systemName: "magnifyingglass")
                        .font(.system(size: 12))
                        .foregroundStyle(ScratchTokens.label.color)
                    FindSearchField(
                        query: $model.findQuery,
                        focusToken: model.findFocusToken,
                        step: model.stepFind,
                        dismiss: { model.closeFind() }
                    )
                    .frame(height: 20)
                    if !model.findQuery.isEmpty {
                        Button {
                            model.findQuery = ""
                        } label: {
                            Image(systemName: "xmark.circle.fill")
                                .font(.system(size: 12))
                                .foregroundStyle(ScratchTokens.label.color)
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel("Clear find text")
                    }
                }
                .padding(.horizontal, 8)
                .frame(maxWidth: 320, minHeight: 28, maxHeight: 28)
                .background(Color(nsColor: preferences.personality.sidebar), in: RoundedRectangle(cornerRadius: 6))
                .overlay { RoundedRectangle(cornerRadius: 6).stroke(ScratchTokens.ruleStrong.color, lineWidth: 0.5) }

                if !model.findQuery.isEmpty {
                    Text(matches.isEmpty ? "No matches" : "\(model.activeFindIndex + 1) of \(matches.count)")
                        .font(.system(size: 12).monospacedDigit())
                        .foregroundStyle(ScratchTokens.label.color)
                        .lineLimit(1)
                }

                HStack(spacing: 2) {
                    Button { model.stepFind(by: -1) } label: {
                        Image(systemName: "chevron.up")
                            .font(.system(size: 12, weight: .medium))
                    }
                    .disabled(matches.isEmpty)
                    .help("Previous match (⇧⌘G)")
                    .accessibilityLabel("Previous match")

                    Button { model.stepFind(by: 1) } label: {
                        Image(systemName: "chevron.down")
                            .font(.system(size: 12, weight: .medium))
                    }
                    .disabled(matches.isEmpty)
                    .help("Next match (⌘G)")
                    .accessibilityLabel("Next match")
                }

                Spacer(minLength: 0)

                Button { model.closeFind() } label: {
                    Image(systemName: "xmark")
                        .font(.system(size: 12, weight: .medium))
                }
                .help("Close Find (Esc)")
                .accessibilityLabel("Close Find")
            }
            .buttonStyle(ScratchControlStyle())
            .padding(.horizontal, 48)
            .frame(height: 40)
            .background(Color(nsColor: preferences.personality.toolbar))

            Rectangle().fill(ScratchTokens.rule.color).frame(height: 0.5)
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Find in Scratch")
    }
}

/// NSTextField wrapper that focuses reliably on open and handles Return / Shift+Return / Esc.
struct FindSearchField: NSViewRepresentable {
    @Binding var query: String
    var focusToken: Int
    var step: (Int) -> Void
    var dismiss: () -> Void

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeNSView(context: Context) -> NSTextField {
        let field = NSTextField()
        field.placeholderString = "Find in scratch"
        field.font = .systemFont(ofSize: 13)
        field.isBezeled = false
        field.drawsBackground = false
        field.focusRingType = .none
        field.isContinuous = true
        field.delegate = context.coordinator
        field.setAccessibilityLabel("Find in scratch")
        context.coordinator.requestFocus(field, token: focusToken)
        return field
    }

    func updateNSView(_ field: NSTextField, context: Context) {
        context.coordinator.parent = self
        if field.stringValue != query { field.stringValue = query }
        context.coordinator.requestFocus(field, token: focusToken)
    }

    final class Coordinator: NSObject, NSTextFieldDelegate {
        var parent: FindSearchField
        private var lastFocusToken: Int = -1

        init(_ parent: FindSearchField) { self.parent = parent }

        func requestFocus(_ field: NSTextField, token: Int) {
            guard token != lastFocusToken else { return }
            lastFocusToken = token
            DispatchQueue.main.async {
                guard let window = field.window else { return }
                window.makeFirstResponder(field)
                field.selectText(nil)
                if let editor = field.currentEditor() as? NSTextView {
                    editor.isContinuousSpellCheckingEnabled = false
                    editor.isAutomaticSpellingCorrectionEnabled = false
                    editor.isAutomaticQuoteSubstitutionEnabled = false
                    editor.isAutomaticDashSubstitutionEnabled = false
                }
            }
        }

        func controlTextDidChange(_ notification: Notification) {
            guard let field = notification.object as? NSTextField else { return }
            parent.query = field.stringValue
        }

        func control(_ control: NSControl, textView: NSTextView, doCommandBy command: Selector) -> Bool {
            switch NSStringFromSelector(command) {
            case "insertNewline:":
                let isShift = NSApp.currentEvent?.modifierFlags.contains(.shift) == true
                parent.step(isShift ? -1 : 1)
                return true
            case "cancelOperation:":
                parent.dismiss()
                return true
            default:
                return false
            }
        }
    }
}
