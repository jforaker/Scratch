import AppKit
import XCTest
@testable import ScratchMac

final class AppearanceTests: XCTestCase {
    @MainActor
    func testBundledAppIconLoadsAllResolutions() throws {
        let icon = try XCTUnwrap(ScratchAppDelegate.appIcon())
        XCTAssertTrue(icon.isValid)
        XCTAssertGreaterThanOrEqual(icon.representations.count, 5)
    }

    @MainActor
    func testThemeAndPersonalityPersistAndInvalidValuesFallBack() throws {
        _ = NSApplication.shared
        let previous = NSApp.appearance
        defer { NSApp.appearance = previous }
        let suite = "ScratchAppearanceTests-\(UUID().uuidString)"
        let defaults = try XCTUnwrap(UserDefaults(suiteName: suite))
        defer { defaults.removePersistentDomain(forName: suite) }
        let preferences = EditorPreferences(defaults: defaults)
        XCTAssertEqual(preferences.scheme, .system)
        XCTAssertEqual(preferences.personality, .survey)
        preferences.scheme = .night
        preferences.personality = .kelp
        XCTAssertEqual(NSApp.appearance?.name, .darkAqua)
        let reopened = EditorPreferences(defaults: defaults)
        XCTAssertEqual(reopened.scheme, .night)
        XCTAssertEqual(reopened.personality, .kelp)
        preferences.scheme = .paper
        XCTAssertEqual(NSApp.appearance?.name, .aqua)
        preferences.scheme = .system
        XCTAssertNil(NSApp.appearance)
        defaults.set("unknown", forKey: "theme.scheme")
        defaults.set("unknown", forKey: "theme.personality")
        let fallback = EditorPreferences(defaults: defaults)
        XCTAssertEqual(fallback.scheme, .system)
        XCTAssertEqual(fallback.personality, .survey)
        defaults.set("dark", forKey: "theme.scheme")
        XCTAssertEqual(EditorPreferences(defaults: defaults).scheme, .night)
    }

    @MainActor
    func testEveryPersonalityHasDistinctSurfacesAndReadableTextInBothAppearances() {
        for name in [NSAppearance.Name.aqua, .darkAqua] {
            let appearance = NSAppearance(named: name)!
            var accents = Set<String>()
            appearance.performAsCurrentDrawingAppearance {
                for personality in ThemePersonality.allCases {
                    let ground = personality.ground.usingColorSpace(.deviceRGB)!
                    let sidebar = personality.sidebar.usingColorSpace(.deviceRGB)!
                    XCTAssertNotEqual(ground, sidebar)
                    let accent = personality.accent.platform.usingColorSpace(.deviceRGB)!
                    accents.insert("\(accent.redComponent),\(accent.greenComponent),\(accent.blueComponent)")
                    let ink = ScratchTokens.ink.platform.usingColorSpace(.deviceRGB)!
                    let a = luminance(ground), b = luminance(ink)
                    XCTAssertGreaterThan((max(a, b) + 0.05) / (min(a, b) + 0.05), 7)
                }
            }
            XCTAssertEqual(accents.count, 5)
        }
    }

    private func luminance(_ color: NSColor) -> Double {
        func linear(_ value: Double) -> Double { value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4) }
        return 0.2126 * linear(color.redComponent) + 0.7152 * linear(color.greenComponent) + 0.0722 * linear(color.blueComponent)
    }
}
