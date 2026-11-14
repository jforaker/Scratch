import AppKit
import MarkdownUI
import SwiftUI

struct MarkdownPreviewContent: View {
  let text: String
  let fontSize: CGFloat
  let lineHeight: CGFloat
  let textInsetHorizontal: CGFloat
  let textInsetVertical: CGFloat
  let contentMaxWidth: CGFloat
  let darkMode: Bool
  var personality: ThemePersonality = .survey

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
      .background(Color(nsColor: personality.ground))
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
        FontFamily(.custom("Barlow-Regular"))
        ForegroundColor(themeTextColor)
        BackgroundColor(.clear)
        FontSize(fontSize)
      }
      .link {
        ForegroundColor(themeLinkColor)
      }
      .code {
        FontFamily(.custom("IBMPlexMono-Regular"))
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

  // Shared design tokens follow the selected appearance.
  private var themeTextColor: Color { ScratchTokens.ink.color }

  private var themeLinkColor: Color { personality.accent.color }

  private var themeInlineCodeBackgroundColor: Color {
    themeCodeBackgroundColor.opacity(darkMode ? 0.82 : 0.74)
  }

  private var themeCodeBackgroundColor: Color {
    Color(nsColor: personality.track)
  }

  private var themeCodeBorderColor: Color {
    ScratchTokens.rule.color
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
          .font(.custom("IBMPlexMono-Regular", fixedSize: fontSize * 0.85))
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
          .font(.system(size: 12, weight: .medium))
          .foregroundColor(textColor)
          .padding(.horizontal, 8)
          .padding(.vertical, 5)
          .background(backgroundColor.opacity(0.92))
          .clipShape(RoundedRectangle(cornerRadius: 5, style: .continuous))
      }
      .buttonStyle(.plain)
      .opacity(isHovering || didCopy ? 1 : 0.65)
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
