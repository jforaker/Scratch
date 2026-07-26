#import <React/RCTBridgeModule.h>
#import <React/RCTEventEmitter.h>

static NSString *const ScratchPadOpenSettingsMenuNotification = @"ScratchPadOpenSettingsMenuNotification";
static NSString *const ScratchPadOpenSettingsMenuEvent = @"openSettingsMenu";
static NSString *const ScratchPadNewNoteNotification = @"ScratchPadNewNoteNotification";
static NSString *const ScratchPadNewNoteEvent = @"newNote";
static NSString *const ScratchPadDeleteNoteNotification = @"ScratchPadDeleteNoteNotification";
static NSString *const ScratchPadDeleteNoteEvent = @"deleteNote";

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
  }

  return self;
}

- (NSArray<NSString *> *)supportedEvents
{
  return @[ScratchPadOpenSettingsMenuEvent, ScratchPadNewNoteEvent, ScratchPadDeleteNoteEvent];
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

- (void)invalidate
{
  [[NSNotificationCenter defaultCenter] removeObserver:self];
  [super invalidate];
}

@end
