import SwiftUI

struct SettingsView: View {
    @ObservedObject var preferences: EditorPreferences

    var body: some View {
        Form {
            Section("Appearance") {
                Picker("Theme", selection: $preferences.scheme) {
                    ForEach(ScratchTheme.allCases) { scheme in Text(scheme.label).tag(scheme) }
                }
                .pickerStyle(.segmented)
                Picker("Color Personality", selection: $preferences.personality) {
                    ForEach(ThemePersonality.allCases) { personality in Text(personality.label).tag(personality) }
                }
                HStack(spacing: 12) {
                    Circle().fill(preferences.personality.accent.color).frame(width: 14, height: 14)
                    Text("Changes apply immediately to all Scratch windows.").font(.caption).foregroundStyle(.secondary)
                }
            }
            Section("Editor") {
                EditorOptions(preferences: preferences)
                Text("Spelling starts off each launch. Font, size, and reading width are remembered.")
                    .font(.caption).foregroundStyle(.secondary)
            }
        }
        .formStyle(.grouped)
        .padding(12)
        .frame(width: 500, height: 500)
    }
}
