import AppKit
import CoreText
import SwiftUI

enum EditorFont: String, CaseIterable, Identifiable {
    case system = "SF Pro", mono = "SF Mono", quattro = "Quattro", barlow = "Barlow"
    case plex = "IBM Plex Mono", cutive = "Cutive Mono"
    var id: String { rawValue }

    var postScriptName: String? {
        switch self {
        case .system, .mono: return nil
        case .quattro: return "iAWriterQuattroS-Regular"
        case .barlow: return "Barlow-Regular"
        case .plex: return "IBMPlexMono-Regular"
        case .cutive: return "CutiveMono-Regular"
        }
    }

    func font(size: CGFloat) -> NSFont {
        if self == .system { return .systemFont(ofSize: size, weight: .regular) }
        if let postScriptName, let font = NSFont(name: postScriptName, size: size) { return font }
        return .monospacedSystemFont(ofSize: size, weight: .regular)
    }
}

@MainActor
final class EditorPreferences: ObservableObject {
    private let defaults: UserDefaults
    static let fontSizes = Array(12...18)
    static let horizontalInset: CGFloat = 48
    static let verticalInset: CGFloat = 32
    static let readableWidth: CGFloat = 804

    @Published var scheme: ScratchTheme {
        didSet { defaults.set(scheme.rawValue, forKey: "theme.scheme"); applyAppearance() }
    }
    @Published var personality: ThemePersonality {
        didSet { defaults.set(personality.rawValue, forKey: "theme.personality") }
    }
    func applyAppearance() { NSApp?.appearance = scheme.appearance }

    @Published var font: EditorFont { didSet { defaults.set(font.rawValue, forKey: "editor.font") } }
    @Published var fontSize: Int { didSet { defaults.set(fontSize, forKey: "editor.fontSize") } }
    @Published var readableWidthEnabled: Bool { didSet { defaults.set(readableWidthEnabled, forKey: "editor.readableWidth") } }
    // Like the original app, spelling is opt-in for each launch.
    @Published var spellChecking = false

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
        Self.registerFonts()
        let storedScheme = defaults.string(forKey: "theme.scheme")
        let migrated = storedScheme == "light" ? "paper" : storedScheme == "dark" ? "night" : storedScheme
        scheme = migrated.flatMap(ScratchTheme.init(rawValue:)) ?? .system
        personality = defaults.string(forKey: "theme.personality").flatMap(ThemePersonality.init(rawValue:)) ?? .survey
        font = defaults.string(forKey: "editor.font").flatMap(EditorFont.init(rawValue:)) ?? .system
        let storedSize = defaults.integer(forKey: "editor.fontSize")
        fontSize = Self.fontSizes.contains(storedSize) ? storedSize : 15
        readableWidthEnabled = defaults.object(forKey: "editor.readableWidth") as? Bool ?? true
    }

    var lineHeight: CGFloat { (CGFloat(fontSize) * 1.65).rounded() }
    var maximumWidth: CGFloat { readableWidthEnabled ? Self.readableWidth : 0 }

    func changeFontSize(by amount: Int) {
        fontSize = min(18, max(12, fontSize + amount))
    }

    private static let registeredFonts: Void = {
        let packagedURL = Bundle.main.resourceURL?.appendingPathComponent("ScratchNative_ScratchMac.bundle")
        let resources = packagedURL.flatMap(Bundle.init(url:)) ?? Bundle.module
        for font in EditorFont.allCases {
            guard let name = font.postScriptName,
                  let url = resources.url(forResource: name, withExtension: "ttf", subdirectory: "Fonts") else { continue }
            CTFontManagerRegisterFontsForURL(url as CFURL, .process, nil)
        }
    }()

    private static func registerFonts() { _ = registeredFonts }
}
