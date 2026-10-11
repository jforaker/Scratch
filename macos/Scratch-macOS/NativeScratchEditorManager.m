#import <React/RCTUIManager.h>
#import <React/RCTViewManager.h>
#import "NativeScratchEditorView.h"

@interface NativeScratchEditorManager : RCTViewManager
@end

@implementation NativeScratchEditorManager

RCT_EXPORT_MODULE(NativeScratchEditor)

- (NSView *)view
{
  return [[NativeScratchEditorView alloc] init];
}

RCT_EXPORT_VIEW_PROPERTY(text, NSString)
RCT_EXPORT_VIEW_PROPERTY(placeholder, NSString)
RCT_EXPORT_VIEW_PROPERTY(fontSize, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(fontFamily, NSString)
RCT_EXPORT_VIEW_PROPERTY(lineHeight, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(textInsetHorizontal, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(textInsetVertical, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(contentMaxWidth, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(editable, BOOL)
RCT_EXPORT_VIEW_PROPERTY(spellChecking, BOOL)
RCT_EXPORT_VIEW_PROPERTY(darkMode, BOOL)
RCT_EXPORT_VIEW_PROPERTY(textColor, NSString)
RCT_EXPORT_VIEW_PROPERTY(insertionPointColor, NSString)
RCT_EXPORT_VIEW_PROPERTY(selectionBackgroundColor, NSString)
RCT_EXPORT_VIEW_PROPERTY(placeholderColor, NSString)
RCT_EXPORT_VIEW_PROPERTY(onChange, RCTBubblingEventBlock)
RCT_EXPORT_VIEW_PROPERTY(onSpellCheckingChange, RCTBubblingEventBlock)
RCT_EXPORT_VIEW_PROPERTY(onLift, RCTBubblingEventBlock)

RCT_EXPORT_METHOD(focus:(nonnull NSNumber *)reactTag)
{
  [self.bridge.uiManager addUIBlock:^(RCTUIManager *uiManager, NSDictionary<NSNumber *, NSView *> *viewRegistry) {
    NSView *view = viewRegistry[reactTag];
    if ([view isKindOfClass:[NativeScratchEditorView class]]) {
      [(NativeScratchEditorView *)view focusTextView];
    }
  }];
}

RCT_EXPORT_METHOD(liftToMargin:(nonnull NSNumber *)reactTag)
{
  [self.bridge.uiManager addUIBlock:^(RCTUIManager *uiManager, NSDictionary<NSNumber *, NSView *> *viewRegistry) {
    NSView *view = viewRegistry[reactTag];
    if ([view isKindOfClass:[NativeScratchEditorView class]]) {
      [(NativeScratchEditorView *)view liftToMargin];
    }
  }];
}

RCT_EXPORT_METHOD(revealSlip:(nonnull NSNumber *)reactTag text:(NSString *)text)
{
  [self.bridge.uiManager addUIBlock:^(RCTUIManager *uiManager, NSDictionary<NSNumber *, NSView *> *viewRegistry) {
    NSView *view = viewRegistry[reactTag];
    if ([view isKindOfClass:[NativeScratchEditorView class]]) {
      [(NativeScratchEditorView *)view revealSlipText:text];
    }
  }];
}

@end
