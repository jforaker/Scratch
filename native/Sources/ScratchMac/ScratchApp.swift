import AppKit
import SwiftUI

@main
struct ScratchApp: App {
    @Environment(\.openWindow) private var openWindow
    @NSApplicationDelegateAdaptor(ScratchAppDelegate.self) private var delegate
    @StateObject private var model = ScratchModel()

    var body: some Scene {
        Window("Scratch Native", id: "main") {
            ContentView(model: model)
                .frame(minWidth: 700, minHeight: 450)
                .onAppear {
                    delegate.model = model
                    delegate.reopenWindow = { openWindow(id: "main") }
                }
        }
        .defaultSize(width: 1050, height: 720)
        .commands {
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
        }
    }
}

@MainActor
final class ScratchAppDelegate: NSObject, NSApplicationDelegate {
    weak var model: ScratchModel?
    var reopenWindow: (() -> Void)?

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.regular)
        NSApp.activate(ignoringOtherApps: true)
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
