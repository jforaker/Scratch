#import <React/RCTBridgeModule.h>
#import <React/RCTEventEmitter.h>

static NSString *const ScratchPadOpenSettingsMenuNotification = @"ScratchPadOpenSettingsMenuNotification";
static NSString *const ScratchPadOpenSettingsMenuEvent = @"openSettingsMenu";
static NSString *const ScratchPadNewNoteNotification = @"ScratchPadNewNoteNotification";
static NSString *const ScratchPadNewNoteEvent = @"newNote";
static NSString *const ScratchPadDeleteNoteNotification = @"ScratchPadDeleteNoteNotification";
static NSString *const ScratchPadDeleteNoteEvent = @"deleteNote";
static NSString *const ScratchPadPutOnShelfNotification = @"ScratchPadPutOnShelfNotification";
static NSString *const ScratchPadPutOnShelfEvent = @"putOnShelf";
static NSString *const ScratchPadRemoveFromShelfNotification = @"ScratchPadRemoveFromShelfNotification";
static NSString *const ScratchPadRemoveFromShelfEvent = @"removeFromShelf";
static NSString *const ScratchPadQuickOpenNotification = @"ScratchPadQuickOpenNotification";
static NSString *const ScratchPadQuickOpenEvent = @"quickOpen";
static NSString *const ScratchPadNavigateBackNotification = @"ScratchPadNavigateBackNotification";
static NSString *const ScratchPadNavigateBackEvent = @"navigateBack";
static NSString *const ScratchPadNavigateForwardNotification = @"ScratchPadNavigateForwardNotification";
static NSString *const ScratchPadNavigateForwardEvent = @"navigateForward";
static NSString *const ScratchPadShelfStateNotification = @"ScratchPadShelfStateNotification";

@interface ScratchPadMenuEmitter : RCTEventEmitter <RCTBridgeModule>
@end

@implementation ScratchPadMenuEmitter {
  BOOL _hasListeners;
}

RCT_EXPORT_MODULE();

+ (BOOL)requiresMainQueueSetup
{
  return YES;
}

- (instancetype)init
{
  if ((self = [super init])) {
    [[NSNotificationCenter defaultCenter] addObserver:self
                                             selector:@selector(handleOpenSettingsMenu:)
                                                 name:ScratchPadOpenSettingsMenuNotification
                                               object:nil];
    [[NSNotificationCenter defaultCenter] addObserver:self
                                             selector:@selector(handleNewNote:)
                                                 name:ScratchPadNewNoteNotification
                                               object:nil];
    [[NSNotificationCenter defaultCenter] addObserver:self
                                             selector:@selector(handleDeleteNote:)
                                                 name:ScratchPadDeleteNoteNotification
                                               object:nil];
    [[NSNotificationCenter defaultCenter] addObserver:self
                                             selector:@selector(handlePutOnShelf:)
                                                 name:ScratchPadPutOnShelfNotification
                                               object:nil];
    [[NSNotificationCenter defaultCenter] addObserver:self
                                             selector:@selector(handleRemoveFromShelf:)
                                                 name:ScratchPadRemoveFromShelfNotification
                                               object:nil];
    [[NSNotificationCenter defaultCenter] addObserver:self
                                             selector:@selector(handleQuickOpen:)
                                                 name:ScratchPadQuickOpenNotification
                                               object:nil];
    [[NSNotificationCenter defaultCenter] addObserver:self
                                             selector:@selector(handleNavigateBack:)
                                                 name:ScratchPadNavigateBackNotification
                                               object:nil];
    [[NSNotificationCenter defaultCenter] addObserver:self
                                             selector:@selector(handleNavigateForward:)
                                                 name:ScratchPadNavigateForwardNotification
                                               object:nil];
  }

  return self;
}

- (NSArray<NSString *> *)supportedEvents
{
  return @[
    ScratchPadOpenSettingsMenuEvent,
    ScratchPadNewNoteEvent,
    ScratchPadDeleteNoteEvent,
    ScratchPadPutOnShelfEvent,
    ScratchPadRemoveFromShelfEvent,
    ScratchPadQuickOpenEvent,
    ScratchPadNavigateBackEvent,
    ScratchPadNavigateForwardEvent
  ];
}

- (void)startObserving
{
  _hasListeners = YES;
}

- (void)stopObserving
{
  _hasListeners = NO;
}

- (void)handleOpenSettingsMenu:(NSNotification *)notification
{
  if (_hasListeners) {
    [self sendEventWithName:ScratchPadOpenSettingsMenuEvent body:@{}];
  }
}

- (void)handleNewNote:(NSNotification *)notification
{
  if (_hasListeners) {
    [self sendEventWithName:ScratchPadNewNoteEvent body:@{}];
  }
}

- (void)handleDeleteNote:(NSNotification *)notification
{
  if (_hasListeners) {
    [self sendEventWithName:ScratchPadDeleteNoteEvent body:@{}];
  }
}

- (void)handlePutOnShelf:(NSNotification *)notification
{
  if (_hasListeners) {
    [self sendEventWithName:ScratchPadPutOnShelfEvent body:@{}];
  }
}

- (void)handleRemoveFromShelf:(NSNotification *)notification
{
  if (_hasListeners) {
    [self sendEventWithName:ScratchPadRemoveFromShelfEvent body:@{}];
  }
}

- (void)handleQuickOpen:(NSNotification *)notification
{
  if (_hasListeners) {
    [self sendEventWithName:ScratchPadQuickOpenEvent body:@{}];
  }
}

- (void)handleNavigateBack:(NSNotification *)notification
{
  if (_hasListeners) {
    [self sendEventWithName:ScratchPadNavigateBackEvent body:@{}];
  }
}

- (void)handleNavigateForward:(NSNotification *)notification
{
  if (_hasListeners) {
    [self sendEventWithName:ScratchPadNavigateForwardEvent body:@{}];
  }
}

// Lets the Scratch menu enable only the action that applies to the open note.
RCT_EXPORT_METHOD(setShelfState:(BOOL)isShelved)
{
  // Menu validation reads this on the main thread.
  dispatch_async(dispatch_get_main_queue(), ^{
    [[NSNotificationCenter defaultCenter] postNotificationName:ScratchPadShelfStateNotification
                                                        object:self
                                                      userInfo:@{@"isShelved": @(isShelved)}];
  });
}

- (void)invalidate
{
  [[NSNotificationCenter defaultCenter] removeObserver:self];
  [super invalidate];
}

@end
