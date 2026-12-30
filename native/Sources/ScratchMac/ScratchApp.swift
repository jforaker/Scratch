import AppKit
import SwiftUI

@main
struct ScratchApp: App {
    @Environment(\.openWindow) private var openWindow
    @NSApplicationDelegateAdaptor(ScratchAppDelegate.self) private var delegate
    @StateObject private var model = ScratchModel()
    @StateObject private var preferences = EditorPreferences()

    var body: some Scene {
        Window("Scratch", id: "main") {
            ContentView(model: model, preferences: preferences)
                .frame(minWidth: 900, minHeight: 500)
                .onAppear {
                    preferences.applyAppearance()
                    delegate.model = model
                    delegate.reopenWindow = { openWindow(id: "main") }
                }
        }
        .defaultSize(width: 1200, height: 800)
        .commands {
            CommandMenu("Scratch") {
                if let note = model.selectedNote {
                    NoteActions(model: model, note: note)
                } else {
                    Text("No scratch selected")
                }
            }
            CommandMenu("Navigate") {
                Button("Quick Open…", action: model.toggleQuickOpen)
                    .keyboardShortcut("k", modifiers: .command)
                    .disabled(!model.isReady || model.isBusy)
                Divider()
                Button("Back", action: model.goBack)
                    .keyboardShortcut("[", modifiers: .command)
                    .disabled(!model.canGoBack)
                Button("Forward", action: model.goForward)
                    .keyboardShortcut("]", modifiers: .command)
                    .disabled(!model.canGoForward)
            }
            CommandMenu("Editor") {
                Button(model.isPreviewing ? "Edit Text" : "Markdown Preview", action: model.togglePreview)
                    .keyboardShortcut("p", modifiers: [.command, .shift])
                    .disabled(model.selectedNote == nil)
                Divider()
                EditorOptions(preferences: preferences)
                Divider()
                Button("Increase Text Size") { preferences.changeFontSize(by: 1) }
                    .keyboardShortcut("+", modifiers: .command)
                    .disabled(preferences.fontSize == 18)
                Button("Decrease Text Size") { preferences.changeFontSize(by: -1) }
                    .keyboardShortcut("-", modifiers: .command)
                    .disabled(preferences.fontSize == 12)
            }
            CommandGroup(replacing: .newItem) {
                Button("New Scratch", action: model.create)
                    .keyboardShortcut("n")
                    .disabled(!model.isReady || model.isBusy)
                Button("Save Scratches", action: model.retrySaves)
                    .keyboardShortcut("s")
                    .disabled(model.dirtyNotes.isEmpty)
                Divider()
                Button("Import Copy of Existing Notes…", action: model.importNotes)
                    .disabled(!model.canImport)
                Button("Show Native Notes in Finder", action: model.revealStore)
            }
            CommandGroup(after: .textEditing) {
                Divider()
                Button("Find in Scratch…", action: model.openFind)
                    .keyboardShortcut("f", modifiers: .command)
                    .disabled(!model.canFind)
                Button("Find Next") { model.stepFind(by: 1) }
                    .keyboardShortcut("g", modifiers: .command)
                    .disabled(!model.isFindVisible || model.findMatches.isEmpty)
                Button("Find Previous") { model.stepFind(by: -1) }
                    .keyboardShortcut("g", modifiers: [.command, .shift])
                    .disabled(!model.isFindVisible || model.findMatches.isEmpty)
            }
        }
        Settings {
            SettingsView(preferences: preferences)
                .preferredColorScheme(preferences.scheme.colorScheme)
                .tint(preferences.personality.accent.color)
                .onAppear { preferences.applyAppearance() }
        }

    }
}

@MainActor
final class ScratchAppDelegate: NSObject, NSApplicationDelegate {
    weak var model: ScratchModel?
    var reopenWindow: (() -> Void)?

    func applicationDidFinishLaunching(_ notification: Notification) {
        if let icon = Self.appIcon() {
            NSApp.applicationIconImage = icon
        }
        NSApp.setActivationPolicy(.regular)
        NSApp.activate(ignoringOtherApps: true)
    }

    static func appIcon() -> NSImage? {
        let packagedURL = Bundle.main.resourceURL?.appendingPathComponent("ScratchNative_ScratchMac.bundle")
        let resources = packagedURL.flatMap(Bundle.init(url:)) ?? Bundle.module
        if let url = resources.url(forResource: "AppIcon", withExtension: "icns")
            ?? Bundle.main.url(forResource: "AppIcon", withExtension: "icns") {
            return NSImage(contentsOf: url)
        }
        return nil
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        guard let model else { return .terminateNow }
        // Queue a barrier after every submitted save. Never discard a failed draft on quit.
        model.finishSaving { saved in
            if !saved {
                let alert = NSAlert()
                alert.messageText = "Some scratches haven’t been saved"
                alert.informativeText = "Scratch will stay open so you can retry saving or copy your text."
                alert.addButton(withTitle: "Keep Editing")
                alert.runModal()
            }
            sender.reply(toApplicationShouldTerminate: saved)
            // The quit request can originate from closing the last window.
            // Recreate that window if termination was cancelled after a save failure.
            if !saved {
                self.reopenWindow?()
                NSApp.activate(ignoringOtherApps: true)
            }
        }
        return .terminateLater
    }
}
