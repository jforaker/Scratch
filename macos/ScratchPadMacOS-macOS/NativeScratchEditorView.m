#import "NativeScratchEditorView.h"

@interface NativeScratchEditorView () <NSTextViewDelegate>
@property (nonatomic, strong) NSScrollView *scrollView;
@property (nonatomic, strong) NSTextView *textView;
@property (nonatomic, assign) BOOL suppressChangeEvent;
@end

@implementation NativeScratchEditorView

- (NSFont *)resolvedFontWithSize:(CGFloat)size
{
  if (_fontFamily.length > 0) {
    NSFont *customFont = [NSFont fontWithName:_fontFamily size:size];
    if (customFont != nil) {
      return customFont;
    }
  }
  return [NSFont systemFontOfSize:size];
}

- (instancetype)initWithFrame:(NSRect)frame
{
  if (self = [super initWithFrame:frame]) {
    _fontSize = 16;
    _lineHeight = 25;
    _textInsetHorizontal = 44;
    _textInsetVertical = 30;
    _editable = YES;
    _markdownPreview = NO;
    _darkMode = NO;
    [self setupScrollView];
    [self setupTextView];
  }
  return self;
}

- (void)setupScrollView
{
  _scrollView = [[NSScrollView alloc] initWithFrame:self.bounds];
  _scrollView.hasVerticalScroller = YES;
  _scrollView.autohidesScrollers = YES;
  _scrollView.drawsBackground = NO;
  _scrollView.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
  [self addSubview:_scrollView];
}

- (void)setupTextView
{
  _textView = [[NSTextView alloc] initWithFrame:_scrollView.bounds];

  // Layout
  _textView.verticallyResizable = YES;
  _textView.horizontallyResizable = NO;
  _textView.autoresizingMask = NSViewWidthSizable;
  _textView.textContainer.widthTracksTextView = YES;
  _textView.minSize = NSMakeSize(0, 0);
  _textView.maxSize = NSMakeSize(CGFLOAT_MAX, CGFLOAT_MAX);

  // Text appearance
  _textView.font = [NSFont userFixedPitchFontOfSize:_fontSize];
  _textView.backgroundColor = [NSColor clearColor];
  _textView.textContainerInset = NSMakeSize(_textInsetHorizontal, _textInsetVertical);
  [self applyTheme];

  // Editing
  _textView.editable = _editable;
  _textView.selectable = YES;
  _textView.richText = NO;
  _textView.allowsUndo = YES;

  // Disable all autocorrect / spell check
  _textView.automaticSpellingCorrectionEnabled = NO;
  _textView.automaticQuoteSubstitutionEnabled = NO;
  _textView.automaticDashSubstitutionEnabled = NO;
  _textView.automaticTextReplacementEnabled = NO;
  _textView.continuousSpellCheckingEnabled = NO;
  _textView.grammarCheckingEnabled = NO;

  _textView.delegate = self;
  _scrollView.documentView = _textView;

  // Listen for text changes
  [[NSNotificationCenter defaultCenter] addObserver:self
                                           selector:@selector(textDidChangeNotification:)
                                               name:NSTextDidChangeNotification
                                             object:_textView];
}

- (void)dealloc
{
  [[NSNotificationCenter defaultCenter] removeObserver:self];
}

#pragma mark - Layout

- (void)layout
{
  [super layout];
  _scrollView.frame = self.bounds;
}

#pragma mark - Props

- (void)setText:(NSString *)text
{
  if ([text isEqualToString:_text ?: @""]) {
    return;
  }
  _text = [text copy];
  [self renderText];
  [self applyTheme];
  [self setNeedsDisplay:YES]; // redraw placeholder if needed
}

- (void)renderText
{
  _suppressChangeEvent = YES;

  if ([self shouldRenderMarkdownPreview]) {
    [_textView.textStorage setAttributedString:[self markdownAttributedStringForText:_text ?: @""]];
  } else {
    _textView.string = _text ?: @"";
  }

  _suppressChangeEvent = NO;
}

- (void)setPlaceholder:(NSString *)placeholder
{
  _placeholder = [placeholder copy];
  [self setNeedsDisplay:YES];
}

- (void)setEditable:(BOOL)editable
{
  _editable = editable;
  [self applyInteractionMode];
  [self renderText];
  [self applyTheme];
}

- (void)setMarkdownPreview:(BOOL)markdownPreview
{
  if (_markdownPreview == markdownPreview) {
    return;
  }

  _markdownPreview = markdownPreview;
  [self applyInteractionMode];
  [self renderText];
  [self applyTheme];
}

- (void)setFontSize:(CGFloat)fontSize
{
  _fontSize = fontSize;
  _textView.font = [NSFont userFixedPitchFontOfSize:fontSize];
  [self renderText];
  [self applyTheme];
}

- (void)setLineHeight:(CGFloat)lineHeight
{
  _lineHeight = lineHeight;
  [self renderText];
  [self applyTheme];
}

- (void)setTextInsetHorizontal:(CGFloat)textInsetHorizontal
{
  _textInsetHorizontal = textInsetHorizontal;
  _textView.textContainerInset = NSMakeSize(_textInsetHorizontal, _textInsetVertical);
  [self setNeedsDisplay:YES];
}

- (void)setTextInsetVertical:(CGFloat)textInsetVertical
{
  _textInsetVertical = textInsetVertical;
  _textView.textContainerInset = NSMakeSize(_textInsetHorizontal, _textInsetVertical);
  [self setNeedsDisplay:YES];
}

- (NSFont *)editorFont
{
  return [NSFont userFixedPitchFontOfSize:_fontSize];
}

- (NSParagraphStyle *)editorParagraphStyle
{
  NSMutableParagraphStyle *paragraphStyle = [[NSMutableParagraphStyle alloc] init];
  paragraphStyle.minimumLineHeight = _lineHeight;
  paragraphStyle.maximumLineHeight = _lineHeight;
  paragraphStyle.lineBreakMode = NSLineBreakByWordWrapping;
  return paragraphStyle;
}

- (void)setDarkMode:(BOOL)darkMode
{
  _darkMode = darkMode;
  [self renderText];
  [self applyTheme];
  [self setNeedsDisplay:YES];
}

- (void)applyInteractionMode
{
  BOOL renderMarkdownPreview = [self shouldRenderMarkdownPreview];
  _textView.editable = _editable && !renderMarkdownPreview;
  _textView.selectable = YES;
  _textView.richText = renderMarkdownPreview;
  _textView.allowsUndo = _editable && !renderMarkdownPreview;
}

- (BOOL)shouldRenderMarkdownPreview
{
  return _markdownPreview || !_editable;
}

- (void)applyTheme
{
  NSColor *textColor = _darkMode
    ? [NSColor colorWithWhite:0.90 alpha:1.0]
    : [NSColor colorWithWhite:0.12 alpha:1.0];

  if ([self shouldRenderMarkdownPreview]) {
    _textView.textColor = textColor;
    _textView.insertionPointColor = textColor;
    [self applySelectedTextAttributesWithTextColor:textColor];
    return;
  }

  // Ensure both existing text and newly typed text follow the active theme.
  _textView.textColor = textColor;
  _textView.insertionPointColor = textColor;

  NSMutableDictionary *typingAttrs = [_textView.typingAttributes mutableCopy];
  if (!typingAttrs) {
    typingAttrs = [NSMutableDictionary dictionary];
  }
  typingAttrs[NSForegroundColorAttributeName] = textColor;
  typingAttrs[NSFontAttributeName] = [self editorFont];
  typingAttrs[NSParagraphStyleAttributeName] = [self editorParagraphStyle];
  _textView.typingAttributes = typingAttrs;

  NSRange fullRange = NSMakeRange(0, _textView.string.length);
  if (fullRange.length > 0) {
    [_textView.textStorage addAttribute:NSForegroundColorAttributeName
                                  value:textColor
                                  range:fullRange];
    [_textView.textStorage addAttribute:NSFontAttributeName
                                  value:[self editorFont]
                                  range:fullRange];
    [_textView.textStorage addAttribute:NSParagraphStyleAttributeName
                                  value:[self editorParagraphStyle]
                                  range:fullRange];
  }

  [self applySelectedTextAttributesWithTextColor:textColor];
}

- (void)applySelectedTextAttributesWithTextColor:(NSColor *)textColor
{
  if (_darkMode) {
    _textView.selectedTextAttributes = @{
      NSBackgroundColorAttributeName: [NSColor colorWithWhite:1.0 alpha:0.2],
      NSForegroundColorAttributeName: textColor,
    };
  } else {
    _textView.selectedTextAttributes = @{
      NSBackgroundColorAttributeName: [NSColor selectedTextBackgroundColor],
      NSForegroundColorAttributeName: textColor,
    };
  }
}

- (NSDictionary *)previewBaseAttributes
{
  NSColor *textColor = _darkMode
    ? [NSColor colorWithWhite:0.90 alpha:1.0]
    : [NSColor colorWithWhite:0.12 alpha:1.0];

  return @{
    NSFontAttributeName: [NSFont systemFontOfSize:_fontSize],
    NSForegroundColorAttributeName: textColor,
    NSParagraphStyleAttributeName: [self previewParagraphStyleWithLineHeight:_lineHeight paragraphSpacing:12],
  };
}

- (NSParagraphStyle *)previewParagraphStyleWithLineHeight:(CGFloat)lineHeight paragraphSpacing:(CGFloat)paragraphSpacing
{
  NSMutableParagraphStyle *paragraphStyle = [[NSMutableParagraphStyle alloc] init];
  paragraphStyle.minimumLineHeight = lineHeight;
  paragraphStyle.maximumLineHeight = lineHeight;
  paragraphStyle.paragraphSpacing = paragraphSpacing;
  paragraphStyle.lineBreakMode = NSLineBreakByWordWrapping;
  return paragraphStyle;
}

- (NSColor *)previewCodeBackgroundColor
{
  return _darkMode
    ? [NSColor colorWithWhite:0.16 alpha:1.0]
    : [NSColor colorWithWhite:0.94 alpha:1.0];
}

- (void)appendString:(NSString *)string attributes:(NSDictionary *)attributes toAttributedString:(NSMutableAttributedString *)attributed
{
  if (string.length == 0) {
    return;
  }

  [attributed appendAttributedString:[[NSAttributedString alloc] initWithString:string attributes:attributes]];
}

- (NSAttributedString *)markdownAttributedStringForText:(NSString *)text
{
  NSMutableAttributedString *result = [[NSMutableAttributedString alloc] init];
  NSArray<NSString *> *lines = [text componentsSeparatedByCharactersInSet:[NSCharacterSet newlineCharacterSet]];
  NSMutableArray<NSString *> *paragraphLines = [NSMutableArray array];
  NSMutableArray<NSString *> *codeLines = [NSMutableArray array];
  NSString *codeLanguage = @"";
  BOOL inCodeBlock = NO;

  void (^flushParagraph)(void) = ^{
    if (paragraphLines.count == 0) {
      return;
    }

    NSString *paragraph = [paragraphLines componentsJoinedByString:@" "];
    [self appendInlineMarkdownString:paragraph
                          attributes:[self previewBaseAttributes]
                   toAttributedString:result];
    [self appendString:@"\n" attributes:[self previewBaseAttributes] toAttributedString:result];
    [paragraphLines removeAllObjects];
  };

  for (NSString *line in lines) {
    NSString *trimmed = [line stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]];

    if (inCodeBlock) {
      if ([trimmed hasPrefix:@"```"]) {
        NSMutableDictionary *attrs = [[self previewBaseAttributes] mutableCopy];
        attrs[NSFontAttributeName] = [NSFont userFixedPitchFontOfSize:MAX(_fontSize - 1, 12)];
        attrs[NSBackgroundColorAttributeName] = [self previewCodeBackgroundColor];
        attrs[NSParagraphStyleAttributeName] = [self previewParagraphStyleWithLineHeight:MAX(_lineHeight - 2, 18) paragraphSpacing:16];

        if (codeLanguage.length > 0) {
          NSMutableDictionary *languageAttrs = [[self previewBaseAttributes] mutableCopy];
          languageAttrs[NSFontAttributeName] = [NSFont systemFontOfSize:12 weight:NSFontWeightMedium];
          languageAttrs[NSForegroundColorAttributeName] = _darkMode
            ? [NSColor colorWithWhite:0.55 alpha:1.0]
            : [NSColor colorWithWhite:0.48 alpha:1.0];
          [self appendString:[NSString stringWithFormat:@"%@\n", codeLanguage] attributes:languageAttrs toAttributedString:result];
        }

        [self appendString:[[codeLines componentsJoinedByString:@"\n"] stringByAppendingString:@"\n"]
                attributes:attrs
        toAttributedString:result];
        [codeLines removeAllObjects];
        codeLanguage = @"";
        inCodeBlock = NO;
        continue;
      }

      [codeLines addObject:line];
      continue;
    }

    if ([trimmed hasPrefix:@"```"]) {
      flushParagraph();
      codeLanguage = [trimmed substringFromIndex:MIN((NSUInteger)3, trimmed.length)];
      codeLanguage = [codeLanguage stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]];
      inCodeBlock = YES;
      continue;
    }

    if (trimmed.length == 0) {
      flushParagraph();
      continue;
    }

    NSRegularExpression *headingRegex = [NSRegularExpression regularExpressionWithPattern:@"^(#{1,6})\\s+(.+)$" options:0 error:nil];
    NSTextCheckingResult *headingMatch = [headingRegex firstMatchInString:trimmed options:0 range:NSMakeRange(0, trimmed.length)];
    if (headingMatch) {
      flushParagraph();
      NSUInteger level = [trimmed substringWithRange:[headingMatch rangeAtIndex:1]].length;
      NSString *heading = [trimmed substringWithRange:[headingMatch rangeAtIndex:2]];
      NSMutableDictionary *attrs = [[self previewBaseAttributes] mutableCopy];
      attrs[NSFontAttributeName] = [NSFont systemFontOfSize:level <= 2 ? 27 : 20 weight:NSFontWeightBold];
      attrs[NSParagraphStyleAttributeName] = [self previewParagraphStyleWithLineHeight:level <= 2 ? 34 : 28 paragraphSpacing:16];
      [self appendInlineMarkdownString:[heading stringByAppendingString:@"\n"] attributes:attrs toAttributedString:result];
      continue;
    }

    NSRegularExpression *orderedRegex = [NSRegularExpression regularExpressionWithPattern:@"^(\\d+)\\.\\s+(.+)$" options:0 error:nil];
    NSTextCheckingResult *orderedMatch = [orderedRegex firstMatchInString:trimmed options:0 range:NSMakeRange(0, trimmed.length)];
    if (orderedMatch) {
      flushParagraph();
      NSString *number = [trimmed substringWithRange:[orderedMatch rangeAtIndex:1]];
      NSString *body = [trimmed substringWithRange:[orderedMatch rangeAtIndex:2]];
      [self appendInlineMarkdownString:[NSString stringWithFormat:@"%@. %@\n", number, body]
                            attributes:[self previewBaseAttributes]
                     toAttributedString:result];
      continue;
    }

    NSRegularExpression *unorderedRegex = [NSRegularExpression regularExpressionWithPattern:@"^[-*+]\\s+(.+)$" options:0 error:nil];
    NSTextCheckingResult *unorderedMatch = [unorderedRegex firstMatchInString:trimmed options:0 range:NSMakeRange(0, trimmed.length)];
    if (unorderedMatch) {
      flushParagraph();
      NSString *body = [trimmed substringWithRange:[unorderedMatch rangeAtIndex:1]];
      [self appendInlineMarkdownString:[NSString stringWithFormat:@"- %@\n", body]
                            attributes:[self previewBaseAttributes]
                     toAttributedString:result];
      continue;
    }

    if ([trimmed isEqualToString:@"---"] || [trimmed isEqualToString:@"***"] || [trimmed isEqualToString:@"___"]) {
      flushParagraph();
      NSMutableDictionary *attrs = [[self previewBaseAttributes] mutableCopy];
      attrs[NSForegroundColorAttributeName] = _darkMode
        ? [NSColor colorWithWhite:0.35 alpha:1.0]
        : [NSColor colorWithWhite:0.78 alpha:1.0];
      [self appendString:@"------------\n" attributes:attrs toAttributedString:result];
      continue;
    }

    [paragraphLines addObject:trimmed];
  }

  if (inCodeBlock) {
    NSMutableDictionary *attrs = [[self previewBaseAttributes] mutableCopy];
    attrs[NSFontAttributeName] = [NSFont userFixedPitchFontOfSize:MAX(_fontSize - 1, 12)];
    attrs[NSBackgroundColorAttributeName] = [self previewCodeBackgroundColor];
    [self appendString:[[codeLines componentsJoinedByString:@"\n"] stringByAppendingString:@"\n"]
            attributes:attrs
    toAttributedString:result];
  }

  flushParagraph();
  return result;
}

- (void)appendInlineMarkdownString:(NSString *)string
                        attributes:(NSDictionary *)attributes
                 toAttributedString:(NSMutableAttributedString *)result
{
  NSRegularExpression *inlineRegex = [NSRegularExpression regularExpressionWithPattern:@"(`[^`]+`|\\[[^\\]]+\\]\\([^)]+\\))" options:0 error:nil];
  NSArray<NSTextCheckingResult *> *matches = [inlineRegex matchesInString:string options:0 range:NSMakeRange(0, string.length)];
  NSUInteger cursor = 0;

  for (NSTextCheckingResult *match in matches) {
    if (match.range.location > cursor) {
      NSString *plain = [string substringWithRange:NSMakeRange(cursor, match.range.location - cursor)];
      [self appendString:plain attributes:attributes toAttributedString:result];
    }

    NSString *token = [string substringWithRange:match.range];
    NSMutableDictionary *inlineAttrs = [attributes mutableCopy];

    if ([token hasPrefix:@"`"] && [token hasSuffix:@"`"] && token.length > 1) {
      NSString *code = [token substringWithRange:NSMakeRange(1, token.length - 2)];
      inlineAttrs[NSFontAttributeName] = [NSFont userFixedPitchFontOfSize:MAX(_fontSize - 1, 12)];
      inlineAttrs[NSBackgroundColorAttributeName] = [self previewCodeBackgroundColor];
      inlineAttrs[NSForegroundColorAttributeName] = _darkMode
        ? [NSColor colorWithCalibratedRed:0.96 green:0.50 blue:0.48 alpha:1.0]
        : [NSColor colorWithCalibratedRed:0.72 green:0.24 blue:0.20 alpha:1.0];
      [self appendString:code attributes:inlineAttrs toAttributedString:result];
    } else {
      NSRegularExpression *linkRegex = [NSRegularExpression regularExpressionWithPattern:@"^\\[([^\\]]+)\\]\\(([^)]+)\\)$" options:0 error:nil];
      NSTextCheckingResult *linkMatch = [linkRegex firstMatchInString:token options:0 range:NSMakeRange(0, token.length)];
      if (linkMatch) {
        NSString *label = [token substringWithRange:[linkMatch rangeAtIndex:1]];
        inlineAttrs[NSForegroundColorAttributeName] = _darkMode
          ? [NSColor colorWithCalibratedRed:0.45 green:0.65 blue:0.85 alpha:1.0]
          : [NSColor colorWithCalibratedRed:0.15 green:0.45 blue:0.73 alpha:1.0];
        inlineAttrs[NSUnderlineStyleAttributeName] = @(NSUnderlineStyleSingle);
        [self appendString:label attributes:inlineAttrs toAttributedString:result];
      } else {
        [self appendString:token attributes:attributes toAttributedString:result];
      }
    }

    cursor = NSMaxRange(match.range);
  }

  if (cursor < string.length) {
    [self appendString:[string substringFromIndex:cursor] attributes:attributes toAttributedString:result];
  }
}

#pragma mark - Placeholder Drawing

- (void)drawRect:(NSRect)dirtyRect
{
  [super drawRect:dirtyRect];

  if (_textView.string.length == 0 && _placeholder.length > 0) {
    NSColor *placeholderColor = _darkMode
      ? [NSColor colorWithWhite:0.55 alpha:1.0]
      : [NSColor placeholderTextColor];
    NSDictionary *attrs = @{
      NSFontAttributeName: [self editorFont],
      NSForegroundColorAttributeName: placeholderColor,
    };
    NSRect insetRect = NSInsetRect(self.bounds, _textInsetHorizontal + 5, _textInsetVertical);
    [_placeholder drawInRect:insetRect withAttributes:attrs];
  }
}

#pragma mark - Text Change Notification

- (void)textDidChangeNotification:(NSNotification *)notification
{
  if (_suppressChangeEvent) {
    return;
  }
  _text = [_textView.string copy];
  if (_onChange) {
    _onChange(@{@"text": _textView.string ?: @""});
  }
  [self setNeedsDisplay:YES]; // update placeholder visibility
}

@end
