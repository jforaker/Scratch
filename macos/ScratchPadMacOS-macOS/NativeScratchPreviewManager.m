#import <React/RCTViewManager.h>
#import "ScratchPadMacOS-Swift.h"

@interface NativeScratchPreviewManager : RCTViewManager
@end

@implementation NativeScratchPreviewManager

RCT_EXPORT_MODULE(NativeScratchPreview)

- (NSView *)view
{
  return [[NativeMarkdownPreviewView alloc] init];
}

RCT_EXPORT_VIEW_PROPERTY(text, NSString)
RCT_EXPORT_VIEW_PROPERTY(fontSize, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(lineHeight, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(textInsetHorizontal, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(textInsetVertical, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(contentMaxWidth, CGFloat)
RCT_EXPORT_VIEW_PROPERTY(darkMode, BOOL)
RCT_EXPORT_VIEW_PROPERTY(textColor, NSString)
RCT_EXPORT_VIEW_PROPERTY(linkColor, NSString)
RCT_EXPORT_VIEW_PROPERTY(codeBackgroundColor, NSString)
RCT_EXPORT_VIEW_PROPERTY(codeBorderColor, NSString)

@end
