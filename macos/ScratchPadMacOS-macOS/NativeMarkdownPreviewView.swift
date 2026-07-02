import AppKit
import MarkdownUI
import SwiftUI

@objcMembers
@objc(NativeMarkdownPreviewView)
public final class NativeMarkdownPreviewView: NSView {
  public var text: String = "" {
    didSet { updateRootView() }
  }

  public var fontSize: CGFloat = 16 {
    didSet { updateRootView() }
  }

  public var lineHeight: CGFloat = 25 {
    didSet { updateRootView() }
  }

  public var textInsetHorizontal: CGFloat = 44 {
    didSet { updateRootView() }
  }

  public var textInsetVertical: CGFloat = 16 {
    didSet { updateRootView() }
  }

  public var contentMaxWidth: CGFloat = 0 {
    didSet { updateRootView() }
  }

  public var darkMode: Bool = false {
    didSet { updateRootView() }
  }

  public var textColor: String? {
    didSet { updateRootView() }
  }

  public var linkColor: String? {
    didSet { updateRootView() }
  }

  public var codeBackgroundColor: String? {
    didSet { updateRootView() }
  }

  public var codeBorderColor: String? {
    didSet { updateRootView() }
  }

  private var hostingView: NSHostingView<MarkdownPreviewContent>?

  public override init(frame frameRect: NSRect) {
    super.init(frame: frameRect)
    setupHostingView()
  }

  public required init?(coder: NSCoder) {
    super.init(coder: coder)
    setupHostingView()
  }

  private func setupHostingView() {
    let hostingView = NSHostingView(rootView: makeRootView())
    hostingView.translatesAutoresizingMaskIntoConstraints = false
    hostingView.setContentHuggingPriority(.defaultLow, for: .horizontal)
    hostingView.setContentHuggingPriority(.defaultLow, for: .vertical)
    addSubview(hostingView)

    NSLayoutConstraint.activate([
      hostingView.leadingAnchor.constraint(equalTo: leadingAnchor),
      hostingView.trailingAnchor.constraint(equalTo: trailingAnchor),
      hostingView.topAnchor.constraint(equalTo: topAnchor),
      hostingView.bottomAnchor.constraint(equalTo: bottomAnchor),
    ])

    self.hostingView = hostingView
  }

  private func updateRootView() {
    hostingView?.rootView = makeRootView()
  }

  private func makeRootView() -> MarkdownPreviewContent {
    MarkdownPreviewContent(
      text: text,
      fontSize: fontSize,
      lineHeight: lineHeight,
      textInsetHorizontal: textInsetHorizontal,
      textInsetVertical: textInsetVertical,
      contentMaxWidth: contentMaxWidth,
      darkMode: darkMode,
      textColor: textColor,
      linkColor: linkColor,
      codeBackgroundColor: codeBackgroundColor,
      codeBorderColor: codeBorderColor
    )
  }
}

private struct MarkdownPreviewContent: View {
  let text: String
  let fontSize: CGFloat
  let lineHeight: CGFloat
  let textInsetHorizontal: CGFloat
  let textInsetVertical: CGFloat
  let contentMaxWidth: CGFloat
  let darkMode: Bool
  let textColor: String?
  let linkColor: String?
  let codeBackgroundColor: String?
  let codeBorderColor: String?

  var body: some View {
    GeometryReader { geometry in
      ScrollView {
        VStack(alignment: .leading, spacing: 0) {
          Markdown(text.isEmpty ? " " : text)
            .markdownTheme(previewTheme)
            .markdownSoftBreakMode(.lineBreak)
            .textSelection(.enabled)
            .frame(maxWidth: readableWidth, alignment: .leading)
        }
        .padding(.leading, effectiveTextInsetHorizontal)
        .padding(.trailing, textInsetHorizontal)
        .padding(.vertical, textInsetVertical)
        .frame(width: geometry.size.width, alignment: .leading)
      }
      .background(Color.clear)
    }
    .environment(\.colorScheme, darkMode ? .dark : .light)
  }

  private var readableWidth: CGFloat? {
    contentMaxWidth > 0 ? contentMaxWidth : nil
  }

  private var effectiveTextInsetHorizontal: CGFloat {
    textInsetHorizontal + 5
  }

  private var previewTheme: Theme {
    let lineSpacing = max(0, (lineHeight - fontSize) / fontSize)

    return Theme.gitHub
      .text {
        ForegroundColor(themeTextColor)
        BackgroundColor(.clear)
        FontSize(fontSize)
      }
      .link {
        ForegroundColor(themeLinkColor)
      }
      .code {
        FontFamilyVariant(.monospaced)
        FontSize(.em(0.85))
        ForegroundColor(themeTextColor)
        BackgroundColor(themeInlineCodeBackgroundColor)
      }
      .paragraph { configuration in
        configuration.label
          .fixedSize(horizontal: false, vertical: true)
          .relativeLineSpacing(.em(lineSpacing))
          .markdownMargin(top: 0, bottom: 16)
      }
      .codeBlock { configuration in
        CodeBlockView(
          content: configuration.content,
          fontSize: fontSize,
          lineHeight: lineHeight,
          textColor: themeTextColor,
          backgroundColor: themeCodeBackgroundColor,
          borderColor: themeCodeBorderColor
        )
        .markdownMargin(top: 0, bottom: 16)
      }
  }

  private var themeTextColor: Color {
    Color(hexString: textColor, fallback: .githubText)
  }

  private var themeLinkColor: Color {
    Color(hexString: linkColor, fallback: .githubLink)
  }

  private var themeInlineCodeBackgroundColor: Color {
    themeCodeBackgroundColor.opacity(darkMode ? 0.82 : 0.74)
  }

  private var themeCodeBackgroundColor: Color {
    Color(hexString: codeBackgroundColor, fallback: .githubCodeBlockBackground)
  }

  private var themeCodeBorderColor: Color {
    Color(hexString: codeBorderColor, fallback: .githubCodeBlockBorder)
  }
}

private struct CodeBlockView: View {
  let content: String
  let fontSize: CGFloat
  let lineHeight: CGFloat
  let textColor: Color
  let backgroundColor: Color
  let borderColor: Color

  @State private var isHovering = false
  @State private var didCopy = false

  var body: some View {
    ZStack(alignment: .topTrailing) {
      ScrollView(.horizontal) {
        Text(content)
          .font(.system(size: fontSize * 0.85, design: .monospaced))
          .foregroundColor(textColor)
          .lineSpacing(max(2, (lineHeight - fontSize) * 0.72))
          .textSelection(.enabled)
          .fixedSize(horizontal: true, vertical: true)
          .padding(.horizontal, 16)
          .padding(.vertical, 14)
      }
      .frame(maxWidth: .infinity, alignment: .leading)

      Button(action: copyContent) {
        Label(didCopy ? "Copied" : "Copy", systemImage: didCopy ? "checkmark" : "doc.on.doc")
          .font(.system(size: 12, weight: .semibold))
          .foregroundColor(textColor)
          .padding(.horizontal, 8)
          .padding(.vertical, 5)
          .background(backgroundColor.opacity(0.92))
          .clipShape(RoundedRectangle(cornerRadius: 5, style: .continuous))
      }
      .buttonStyle(.plain)
      .opacity(isHovering || didCopy ? 1 : 0)
      .padding(.top, 8)
      .padding(.trailing, 8)
      .accessibilityLabel(didCopy ? "Copied code block" : "Copy code block")
    }
    .background(backgroundColor)
    .clipShape(RoundedRectangle(cornerRadius: 6, style: .continuous))
    .overlay {
      RoundedRectangle(cornerRadius: 6, style: .continuous)
        .stroke(borderColor, lineWidth: 1)
    }
    .onHover { isHovering = $0 }
  }

  private func copyContent() {
    NSPasteboard.general.clearContents()
    NSPasteboard.general.setString(content, forType: .string)

    didCopy = true
    DispatchQueue.main.asyncAfter(deadline: .now() + 1) {
      didCopy = false
    }
  }
}

private extension Color {
  init(hexString: String?, fallback: Color) {
    guard var hex = hexString?.trimmingCharacters(in: .whitespacesAndNewlines), !hex.isEmpty else {
      self = fallback
      return
    }

    if hex.hasPrefix("#") {
      hex.removeFirst()
    }

    guard hex.count == 6 || hex.count == 8, let value = UInt64(hex, radix: 16) else {
      self = fallback
      return
    }

    let red: Double
    let green: Double
    let blue: Double
    let opacity: Double

    if hex.count == 8 {
      red = Double((value >> 24) & 0xFF) / 255.0
      green = Double((value >> 16) & 0xFF) / 255.0
      blue = Double((value >> 8) & 0xFF) / 255.0
      opacity = Double(value & 0xFF) / 255.0
    } else {
      red = Double((value >> 16) & 0xFF) / 255.0
      green = Double((value >> 8) & 0xFF) / 255.0
      blue = Double(value & 0xFF) / 255.0
      opacity = 1.0
    }

    self = Color(red: red, green: green, blue: blue, opacity: opacity)
  }

  static let githubText = Color(
    light: Color(rgba: 0x2429_2fff),
    dark: Color(rgba: 0xe6ed_f3ff)
  )

  static let githubLink = Color(
    light: Color(rgba: 0x0969_daff),
    dark: Color(rgba: 0x58a6_ffff)
  )

  static let githubInlineCodeBackground = Color(
    light: Color(rgba: 0x818b_981f),
    dark: Color(rgba: 0x6e76_861f)
  )

  static let githubCodeBlockBackground = Color(
    light: Color(rgba: 0xf6f8_faff),
    dark: Color(rgba: 0x161b_22ff)
  )

  static let githubCodeBlockBorder = Color(
    light: Color(rgba: 0xd0d7_deff),
    dark: Color(rgba: 0x3036_3dff)
  )
}
