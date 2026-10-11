#import <Cocoa/Cocoa.h>
#import <React/RCTComponent.h>

@interface NativeScratchEditorView : NSView

@property (nonatomic, copy) NSString *text;
@property (nonatomic, copy) NSString *placeholder;
@property (nonatomic, assign) CGFloat fontSize;
@property (nonatomic, copy) NSString *fontFamily;
@property (nonatomic, assign) CGFloat lineHeight;
@property (nonatomic, assign) CGFloat textInsetHorizontal;
@property (nonatomic, assign) CGFloat textInsetVertical;
@property (nonatomic, assign) CGFloat contentMaxWidth;
@property (nonatomic, assign) BOOL editable;
// Opt-in native spell check (NSTextView continuous spelling). Off by default.
@property (nonatomic, assign) BOOL spellChecking;
@property (nonatomic, assign) BOOL darkMode;
@property (nonatomic, copy) NSString *textColor;
@property (nonatomic, copy) NSString *insertionPointColor;
@property (nonatomic, copy) NSString *selectionBackgroundColor;
@property (nonatomic, copy) NSString *placeholderColor;
@property (nonatomic, copy) RCTBubblingEventBlock onChange;
@property (nonatomic, copy) RCTBubblingEventBlock onSpellCheckingChange;
@property (nonatomic, copy) RCTBubblingEventBlock onLift;

- (void)focusTextView;
- (void)userToggledSpellChecking;
- (void)liftToMargin;
- (void)revealSlipText:(NSString *)slipText;

@end
