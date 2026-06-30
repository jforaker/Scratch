#import <React/RCTViewManager.h>
#import "NativeScratchEditorView.h"

@interface NativeScratchPreviewManager : RCTViewManager
@end

@implementation NativeScratchPreviewManager

RCT_EXPORT_MODULE(NativeScratchPreview)

- (NSView *)view
{
  NativeScratchEditorView *view = [[NativeScratchEditorView alloc] init];
  view.editable = NO;
  view.markdownPreview = YES;
  return view;
}

RCT_EXPORT_VIEW_PROPERTY(text, NSString)
RCT_EXPORT_VIEW_PROPERTY(fontSize, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(lineHeight, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(textInsetHorizontal, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(textInsetVertical, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(darkMode, BOOL)

@end
