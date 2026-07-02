#import <React/RCTBridgeModule.h>
#import <React/RCTEventEmitter.h>

static NSString *const ScratchPadOpenSettingsMenuNotification = @"ScratchPadOpenSettingsMenuNotification";
static NSString *const ScratchPadOpenSettingsMenuEvent = @"openSettingsMenu";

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
  }

  return self;
}

- (NSArray<NSString *> *)supportedEvents
{
  return @[ScratchPadOpenSettingsMenuEvent];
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

- (void)invalidate
{
  [[NSNotificationCenter defaultCenter] removeObserver:self];
  [super invalidate];
}

@end
