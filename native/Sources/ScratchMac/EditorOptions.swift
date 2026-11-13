import SwiftUI

struct EditorOptions: View {
    @ObservedObject var preferences: EditorPreferences

    var body: some View {
        Picker("Font", selection: $preferences.font) {
            ForEach(EditorFont.allCases) { font in Text(font.rawValue).tag(font) }
        }
        Picker("Text Size", selection: $preferences.fontSize) {
            ForEach(EditorPreferences.fontSizes, id: \.self) { size in Text("\(size) pt").tag(size) }
        }
        Toggle("Readable Width", isOn: $preferences.readableWidthEnabled)
        Toggle("Check Spelling While Typing", isOn: $preferences.spellChecking)
            .keyboardShortcut(";", modifiers: [.command, .option])
    }
}
