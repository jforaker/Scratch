#import "NativeScratchEditorView.h"

static NSString *const ScratchPadDeleteNoteNotification = @"ScratchPadDeleteNoteNotification";

@interface ScratchPadTextView : NSTextView
@end

@implementation ScratchPadTextView

- (BOOL)performKeyEquivalent:(NSEvent *)event
{
  NSEventModifierFlags flags = event.modifierFlags & NSEventModifierFlagDeviceIndependentFlagsMask;
  NSString *characters = event.charactersIgnoringModifiers.lowercaseString;
  BOOL isUndoShortcut =
    [characters isEqualToString:@"z"] &&
    (flags == NSEventModifierFlagCommand ||
     flags == (NSEventModifierFlagCommand | NSEventModifierFlagShift));
  BOOL isDeleteNoteShortcut =
    characters.length == 1 &&
    [characters characterAtIndex:0] == NSDeleteCharacter &&
    flags == NSEventModifierFlagCommand;

  if (isDeleteNoteShortcut) {
    [[NSNotificationCenter defaultCenter] postNotificationName:ScratchPadDeleteNoteNotification object:self];
    return YES;
  }

  if (!isUndoShortcut) {
    return [super performKeyEquivalent:event];
  }

  if ((flags & NSEventModifierFlagShift) == NSEventModifierFlagShift) {
    [self redo:self];
  } else {
    [self undo:self];
  }

  return YES;
}

- (void)undo:(id)sender
{
  NSUndoManager *undoManager = self.undoManager;
  if (undoManager.canUndo) {
    [undoManager undo];
  }
}

- (void)redo:(id)sender
{
  NSUndoManager *undoManager = self.undoManager;
  if (undoManager.canRedo) {
    [undoManager redo];
  }
}

- (BOOL)validateUserInterfaceItem:(id<NSValidatedUserInterfaceItem>)item
{
  if (item.action == @selector(undo:)) {
    return self.undoManager.canUndo;
  }

  if (item.action == @selector(redo:)) {
    return self.undoManager.canRedo;
  }

  return [super validateUserInterfaceItem:item];
}

@end

@interface NativeScratchEditorView () <NSTextViewDelegate>
@property (nonatomic, strong) NSScrollView *scrollView;
@property (nonatomic, strong) NSTextView *textView;
@property (nonatomic, assign) BOOL suppressChangeEvent;
@end

@implementation NativeScratchEditorView

- (instancetype)initWithFrame:(NSRect)frame
{
  if (self = [super initWithFrame:frame]) {
    _fontSize = 16;
    _lineHeight = 25;
    _textInsetHorizontal = 44;
    _textInsetVertical = 30;
    _contentMaxWidth = 0;
    _editable = YES;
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
  _textView = [[ScratchPadTextView alloc] initWithFrame:_scrollView.bounds];

  // Layout
  _textView.verticallyResizable = YES;
  _textView.horizontallyResizable = NO;
  _textView.autoresizingMask = NSViewWidthSizable;
  _textView.textContainer.widthTracksTextView = YES;
  _textView.minSize = NSMakeSize(0, 0);
  _textView.maxSize = NSMakeSize(CGFLOAT_MAX, CGFLOAT_MAX);

  // Text appearance
  _textView.font = [self editorFont];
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
  [self updateTextViewFrame];
}

#pragma mark - Props

- (void)setText:(NSString *)text
{
  if ([text isEqualToString:_text ?: @""]) {
    return;
  }

  if ([self isTextViewFocused]) {
    _text = [_textView.string copy];
    return;
  }

  _text = [text copy];
  [self renderText];
  [self applyTheme];
  [self setNeedsDisplay:YES]; // redraw placeholder if needed
}

- (BOOL)isTextViewFocused
{
  return self.window.firstResponder == _textView;
}

- (void)focusTextView
{
  [self.window makeFirstResponder:_textView];
}

- (void)renderText
{
  _suppressChangeEvent = YES;
  _textView.string = _text ?: @"";
  [_textView.undoManager removeAllActions];
  _suppressChangeEvent = NO;
}

- (void)setPlaceholder:(NSString *)placeholder
{
  if ([placeholder isEqualToString:_placeholder ?: @""]) {
    return;
  }
  _placeholder = [placeholder copy];
  [self setNeedsDisplay:YES];
}

- (void)setEditable:(BOOL)editable
{
  if (_editable == editable) {
    return;
  }
  _editable = editable;
  [self applyInteractionMode];
  [self applyTheme];
}

- (void)setFontSize:(CGFloat)fontSize
{
  if (_fontSize == fontSize) {
    return;
  }
  _fontSize = fontSize;
  _textView.font = [self editorFont];
  [self applyTheme];
}

- (void)setFontFamily:(NSString *)fontFamily
{
  if ([fontFamily isEqualToString:_fontFamily ?: @""]) {
    return;
  }
  _fontFamily = [fontFamily copy];
  _textView.font = [self editorFont];
  [self applyTheme];
}

- (void)setLineHeight:(CGFloat)lineHeight
{
  if (_lineHeight == lineHeight) {
    return;
  }
  _lineHeight = lineHeight;
  [self applyTheme];
}

- (void)setTextInsetHorizontal:(CGFloat)textInsetHorizontal
{
  if (_textInsetHorizontal == textInsetHorizontal) {
    return;
  }
  _textInsetHorizontal = textInsetHorizontal;
  _textView.textContainerInset = NSMakeSize(_textInsetHorizontal, _textInsetVertical);
  [self updateTextViewFrame];
  [self setNeedsDisplay:YES];
}

- (void)setTextInsetVertical:(CGFloat)textInsetVertical
{
  if (_textInsetVertical == textInsetVertical) {
    return;
  }
  _textInsetVertical = textInsetVertical;
  _textView.textContainerInset = NSMakeSize(_textInsetHorizontal, _textInsetVertical);
  [self updateTextViewFrame];
  [self setNeedsDisplay:YES];
}

- (void)setContentMaxWidth:(CGFloat)contentMaxWidth
{
  if (_contentMaxWidth == contentMaxWidth) {
    return;
  }
  _contentMaxWidth = contentMaxWidth;
  [self updateTextViewFrame];
  [self setNeedsDisplay:YES];
}

- (void)updateTextViewFrame
{
  if (!_textView || !_scrollView) {
    return;
  }

  CGFloat availableWidth = NSWidth(_scrollView.contentView.bounds);
  CGFloat readableWidth = _contentMaxWidth > 0 ? MIN(_contentMaxWidth, availableWidth) : availableWidth;
  CGFloat documentWidth = readableWidth + (_textInsetHorizontal * 2);
  documentWidth = MIN(documentWidth, availableWidth);
  CGFloat documentHeight = MAX(NSHeight(_scrollView.contentView.bounds), NSHeight(_textView.frame));

  _textView.frame = NSMakeRect(0, 0, documentWidth, documentHeight);
  _textView.textContainer.containerSize = NSMakeSize(MAX(0, documentWidth - (_textInsetHorizontal * 2)), CGFLOAT_MAX);
}

- (NSFont *)editorFont
{
  if ([_fontFamily isEqualToString:@"system"]) {
    return [NSFont systemFontOfSize:_fontSize weight:NSFontWeightRegular];
  }
  if (_fontFamily.length > 0) {
    NSFont *font = [NSFont fontWithName:_fontFamily size:_fontSize];
    if (font) {
      return font;
    }
  }
  return [NSFont monospacedSystemFontOfSize:_fontSize weight:NSFontWeightRegular];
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
  if (_darkMode == darkMode) {
    return;
  }
  _darkMode = darkMode;
  [self applyTheme];
  [self setNeedsDisplay:YES];
}

- (void)setTextColor:(NSString *)textColor
{
  if ([textColor isEqualToString:_textColor ?: @""]) {
    return;
  }
  _textColor = [textColor copy];
  [self applyTheme];
  [self setNeedsDisplay:YES];
}

- (void)setInsertionPointColor:(NSString *)insertionPointColor
{
  if ([insertionPointColor isEqualToString:_insertionPointColor ?: @""]) {
    return;
  }
  _insertionPointColor = [insertionPointColor copy];
  [self applyTheme];
}

- (void)setSelectionBackgroundColor:(NSString *)selectionBackgroundColor
{
  if ([selectionBackgroundColor isEqualToString:_selectionBackgroundColor ?: @""]) {
    return;
  }
  _selectionBackgroundColor = [selectionBackgroundColor copy];
  [self applyTheme];
}

- (void)setPlaceholderColor:(NSString *)placeholderColor
{
  if ([placeholderColor isEqualToString:_placeholderColor ?: @""]) {
    return;
  }
  _placeholderColor = [placeholderColor copy];
  [self setNeedsDisplay:YES];
}

- (void)applyInteractionMode
{
  _textView.editable = _editable;
  _textView.selectable = YES;
  _textView.richText = NO;
  _textView.allowsUndo = _editable;
}

- (void)applyTheme
{
  NSColor *fallbackTextColor = _darkMode
    ? [NSColor colorWithWhite:0.90 alpha:1.0]
    : [NSColor colorWithWhite:0.12 alpha:1.0];
  NSColor *textColor = [self colorFromHexString:_textColor fallbackColor:fallbackTextColor];
  NSColor *insertionPointColor = [self colorFromHexString:_insertionPointColor fallbackColor:textColor];

  // Ensure both existing text and newly typed text follow the active theme.
  _textView.textColor = textColor;
  _textView.insertionPointColor = insertionPointColor;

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
  NSColor *fallbackSelectionColor = _darkMode
    ? [NSColor colorWithWhite:1.0 alpha:0.2]
    : [NSColor selectedTextBackgroundColor];
  NSColor *selectionColor = [self colorFromHexString:_selectionBackgroundColor fallbackColor:fallbackSelectionColor];

  _textView.selectedTextAttributes = @{
    NSBackgroundColorAttributeName: selectionColor,
    NSForegroundColorAttributeName: textColor,
  };
}

- (NSColor *)colorFromHexString:(NSString *)hexString fallbackColor:(NSColor *)fallbackColor
{
  if (hexString.length == 0) {
    return fallbackColor;
  }

  NSString *cleanHex = [[hexString stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]] uppercaseString];
  if ([cleanHex hasPrefix:@"#"]) {
    cleanHex = [cleanHex substringFromIndex:1];
  }

  if (cleanHex.length != 6 && cleanHex.length != 8) {
    return fallbackColor;
  }

  unsigned long long rgbaValue = 0;
  NSScanner *scanner = [NSScanner scannerWithString:cleanHex];
  if (![scanner scanHexLongLong:&rgbaValue]) {
    return fallbackColor;
  }

  CGFloat red;
  CGFloat green;
  CGFloat blue;
  CGFloat alpha;

  if (cleanHex.length == 8) {
    red = ((rgbaValue >> 24) & 0xFF) / 255.0;
    green = ((rgbaValue >> 16) & 0xFF) / 255.0;
    blue = ((rgbaValue >> 8) & 0xFF) / 255.0;
    alpha = (rgbaValue & 0xFF) / 255.0;
  } else {
    red = ((rgbaValue >> 16) & 0xFF) / 255.0;
    green = ((rgbaValue >> 8) & 0xFF) / 255.0;
    blue = (rgbaValue & 0xFF) / 255.0;
    alpha = 1.0;
  }

  return [NSColor colorWithCalibratedRed:red green:green blue:blue alpha:alpha];
}

#pragma mark - Placeholder Drawing

- (void)drawRect:(NSRect)dirtyRect
{
  [super drawRect:dirtyRect];

  if (_textView.string.length == 0 && _placeholder.length > 0) {
    NSColor *fallbackPlaceholderColor = _darkMode
      ? [NSColor colorWithWhite:0.55 alpha:1.0]
      : [NSColor placeholderTextColor];
    NSColor *placeholderColor = [self colorFromHexString:_placeholderColor fallbackColor:fallbackPlaceholderColor];
    NSDictionary *attrs = @{
      NSFontAttributeName: [self editorFont],
      NSForegroundColorAttributeName: placeholderColor,
    };
    CGFloat placeholderWidth = _contentMaxWidth > 0 ? MIN(_contentMaxWidth, MAX(0, NSWidth(self.bounds) - (_textInsetHorizontal * 2))) : NSWidth(self.bounds);
    NSRect insetRect = NSMakeRect(_textInsetHorizontal + 5, _textInsetVertical, placeholderWidth, NSHeight(self.bounds) - (_textInsetVertical * 2));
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
