import AppKit
import ScratchCore
import SwiftUI

struct QuickOpenPalette: View {
    @ObservedObject var model: ScratchModel
    @ObservedObject var preferences: EditorPreferences

    var body: some View {
        GeometryReader { geometry in
            let results = model.quickOpenResults
            let activeIndex = min(max(0, model.quickOpenIndex), results.count - 1)
            ZStack(alignment: .top) {
                Color.black.opacity(0.25)
                    .contentShape(Rectangle())
                    .onTapGesture { model.closeQuickOpen() }
                    .accessibilityLabel("Close Quick Open")
                    .accessibilityAddTraits(.isButton)
                VStack(spacing: 0) {
                    HStack(spacing: 10) {
                        Image(systemName: "magnifyingglass").foregroundStyle(.secondary)
                        QuickOpenSearchField(query: $model.quickOpenQuery,
                            move: model.moveQuickOpenSelection,
                            activate: model.activateQuickOpenSelection, dismiss: model.closeQuickOpen)
                            .frame(height: 32)
                        Text("⌘K").font(.caption).foregroundStyle(.secondary)
                        Button(action: model.closeQuickOpen) { Image(systemName: "xmark") }
                            .buttonStyle(.plain).accessibilityLabel("Close Quick Open")
                            .keyboardShortcut(.cancelAction)
                    }
                    .padding(14)
                    Divider()
                    ScrollViewReader { reader in
                        ScrollView {
                            VStack(spacing: 3) {
                                ForEach(Array(results.enumerated()), id: \.element.id) { index, result in
                                    if case .create = result.action, index > 0 { Divider().padding(.vertical, 3) }
                                    Button { model.activateQuickOpen(result) } label: {
                                        HStack(spacing: 12) {
                                            if case .create = result.action { Image(systemName: "square.and.pencil") }
                                            VStack(alignment: .leading, spacing: 4) {
                                                Text(result.title).font(.body.weight(.medium)).lineLimit(1)
                                                if !result.detail.isEmpty {
                                                    Text(result.detail).font(.caption).foregroundStyle(.secondary).lineLimit(1)
                                                }
                                            }
                                            Spacer(minLength: 8)
                                            Text(result.location).font(.caption).foregroundStyle(.secondary)
                                        }
                                        .frame(maxWidth: .infinity, minHeight: 42, alignment: .leading)
                                        .padding(.horizontal, 12).padding(.vertical, 6)
                                        .contentShape(Rectangle())
                                        .background(index == activeIndex ? preferences.personality.selection.color : .clear,
                                                    in: RoundedRectangle(cornerRadius: 7))
                                    }
                                    .buttonStyle(.plain)
                                    .accessibilityAddTraits(index == activeIndex ? .isSelected : [])
                                    .id(result.id)
                                }
                            }
                            .padding(8)
                        }
                        .frame(height: min(360, max(100, geometry.size.height - 154), CGFloat(results.count) * 58 + 20))
                        .onChange(of: activeIndex) { _, _ in
                            reader.scrollTo(results[activeIndex].id)
                        }
                        .onChange(of: model.quickOpenQuery) { _, _ in
                            reader.scrollTo(results[activeIndex].id)
                        }
                    }
                    Divider()
                    Text("↑↓ to move · Return to open · Esc to close")
                        .font(.caption).foregroundStyle(.secondary).padding(10)
                }
                .background(Color(nsColor: preferences.personality.sidebar), in: RoundedRectangle(cornerRadius: 12))
                .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(.separator, lineWidth: 0.5) }
                .shadow(radius: 24, y: 12)
                .frame(maxWidth: 560)
                .padding(.horizontal, 24).padding(.top, 28)
                .accessibilityElement(children: .contain)
                .accessibilityLabel("Quick Open")
                .accessibilityAddTraits(.isModal)
            }
        }
    }
}

/// Handle navigation at the field-editor delegate boundary. NSTextField otherwise
/// consumes arrows/Return before SwiftUI's move/submit handlers can see them.
struct QuickOpenSearchField: NSViewRepresentable {
    @Binding var query: String
    var move: (Int) -> Void
    var activate: () -> Void
    var dismiss: () -> Void

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeNSView(context: Context) -> NSTextField {
        let field = NSTextField()
        field.placeholderString = "Jump to a scratch"
        field.font = .systemFont(ofSize: 18)
        field.isBezeled = false
        field.drawsBackground = false
        field.focusRingType = .none
        field.isContinuous = true
        field.delegate = context.coordinator
        field.setAccessibilityLabel("Jump to a scratch")
        DispatchQueue.main.async {
            field.window?.makeFirstResponder(field)
            if let editor = field.currentEditor() as? NSTextView {
                editor.isContinuousSpellCheckingEnabled = false
                editor.isAutomaticSpellingCorrectionEnabled = false
                editor.isAutomaticQuoteSubstitutionEnabled = false
                editor.isAutomaticDashSubstitutionEnabled = false
            }
        }
        return field
    }

    func updateNSView(_ field: NSTextField, context: Context) {
        context.coordinator.parent = self
        if field.stringValue != query { field.stringValue = query }
    }

    final class Coordinator: NSObject, NSTextFieldDelegate {
        var parent: QuickOpenSearchField
        init(_ parent: QuickOpenSearchField) { self.parent = parent }
        func controlTextDidChange(_ notification: Notification) {
            guard let field = notification.object as? NSTextField else { return }
            parent.query = field.stringValue
        }
        func control(_ control: NSControl, textView: NSTextView, doCommandBy command: Selector) -> Bool {
            switch NSStringFromSelector(command) {
            case "moveUp:": parent.move(-1)
            case "moveDown:": parent.move(1)
            case "insertNewline:": parent.activate()
            case "cancelOperation:": parent.dismiss()
            default: return false
            }
            return true
        }
    }
}
