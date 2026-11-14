import AppKit
import SwiftUI

enum ThemePersonality: String, CaseIterable, Identifiable {
    case survey, scratch, kelp = "break", trace, gauge
    var id: String { rawValue }
    var label: String {
        switch self {
        case .survey: return "Survey Blue"
        case .scratch: return "Cyanotype"
        case .kelp: return "Kelp"
        case .trace: return "Phosphor"
        case .gauge: return "Slate"
        }
    }
    var accent: ScratchColor {
        switch self {
        case .survey: return ScratchTokens.survey
        case .scratch: return ScratchTokens.scratchAccent
        case .kelp: return ScratchTokens.nominal
        case .trace: return ScratchTokens.phosphor
        case .gauge: return ScratchTokens.gaugeAccent
        }
    }
    var selection: ScratchColor {
        switch self {
        case .survey: return ScratchTokens.surveyWash
        case .scratch: return ScratchTokens.scratchSelection
        case .kelp: return ScratchTokens.nominalSelection
        case .trace: return ScratchTokens.phosphorSelection
        case .gauge: return ScratchTokens.gaugeSelection
        }
    }
    private var surfaces: [(String, String)] {
        switch self {
        case .survey: return [("#F5F6FA", "#11131B"), ("#EAEDF6", "#191D2B"), ("#EFF1F8", "#171A26"), ("#E2E7F2", "#23283A")]
        case .scratch: return [("#F3F7F8", "#101619"), ("#E7F0F2", "#192328"), ("#EDF4F5", "#152025"), ("#DDE9EC", "#223138")]
        case .kelp: return [("#F4F7F3", "#111713"), ("#E8F0E9", "#1A261F"), ("#EDF4ED", "#172119"), ("#DDE9DF", "#24342A")]
        case .trace: return [("#F7F8EF", "#15170F"), ("#EFF2DF", "#222719"), ("#F3F5E8", "#1C2115"), ("#E6EBCF", "#303722")]
        case .gauge: return [("#F4F6F7", "#121619"), ("#E9EEF0", "#1D252A"), ("#EEF2F3", "#182025"), ("#DFE6E9", "#29343A")]
        }
    }
    private func surface(_ index: Int) -> NSColor {
        let (paper, night) = surfaces[index]
        func rgba(_ hex: String) -> ScratchRGBA {
            let value = Int(hex.dropFirst(), radix: 16)!
            return ScratchRGBA((value >> 16) & 255, (value >> 8) & 255, value & 255, 1)
        }
        return ScratchColor(rgba(paper), rgba(night)).platform
    }
    var ground: NSColor { surface(0) }
    var sidebar: NSColor { surface(1) }
    var toolbar: NSColor { surface(2) }
    var track: NSColor { surface(3) }
}

extension ScratchTheme: Identifiable {
    public var id: String { rawValue }
    var label: String { rawValue.capitalized }
    var colorScheme: ColorScheme? {
        switch self {
        case .system: return nil
        case .paper: return .light
        case .night: return .dark
        }
    }
}
