#import "AppDelegate.h"

#import <React/RCTBundleURLProvider.h>
#import <ReactAppDependencyProvider/RCTAppDependencyProvider.h>

@implementation AppDelegate {
  // Mirrors whether the open scratch is on the Shelf, so the Scratch menu can
  // enable only the action that applies. Pushed over from JS.
  BOOL _isScratchShelved;
  id _navigationMouseMonitor;
}

static NSString *const ScratchPadOpenSettingsMenuNotification = @"ScratchPadOpenSettingsMenuNotification";
static NSString *const ScratchPadNewNoteNotification = @"ScratchPadNewNoteNotification";
static NSString *const ScratchPadPutOnShelfNotification = @"ScratchPadPutOnShelfNotification";
static NSString *const ScratchPadRemoveFromShelfNotification = @"ScratchPadRemoveFromShelfNotification";
static NSString *const ScratchPadShelfStateNotification = @"ScratchPadShelfStateNotification";
static NSString *const ScratchPadQuickOpenNotification = @"ScratchPadQuickOpenNotification";
static NSString *const ScratchPadNavigateBackNotification = @"ScratchPadNavigateBackNotification";
static NSString *const ScratchPadNavigateForwardNotification = @"ScratchPadNavigateForwardNotification";
static const NSInteger ScratchPadBackMouseButton = 3;
static const NSInteger ScratchPadForwardMouseButton = 4;
static const CGFloat ScratchPadToolbarHeight = 52.0;

- (void)applicationDidFinishLaunching:(NSNotification *)notification
{
  [[NSNotificationCenter defaultCenter] addObserver:self
                                           selector:@selector(handleShelfStateChanged:)
                                               name:ScratchPadShelfStateNotification
                                             object:nil];

  __weak AppDelegate *weakSelf = self;
  _navigationMouseMonitor = [NSEvent addLocalMonitorForEventsMatchingMask:NSEventMaskOtherMouseDown
                                                                   handler:^NSEvent *(NSEvent *event) {
    if (event.buttonNumber == ScratchPadBackMouseButton) {
      [weakSelf navigateBack:nil];
      return nil;
    }
    if (event.buttonNumber == ScratchPadForwardMouseButton) {
      [weakSelf navigateForward:nil];
      return nil;
    }
    return event;
  }];

  self.moduleName = @"Scratch";
  // You can add your custom initial props in the dictionary below.
  // They will be passed down to the ViewController used by React Native.
  self.initialProps = @{};
  self.dependencyProvider = [RCTAppDependencyProvider new];
  
  [super applicationDidFinishLaunching:notification];

  // Let the React toolbar occupy the title-bar area while keeping AppKit's
  // window controls, fullscreen behavior, and resize affordances. This is the
  // same native-window pattern used by Mac apps with custom headers.
  self.window.styleMask |= NSWindowStyleMaskFullSizeContentView;
  self.window.titlebarAppearsTransparent = YES;
  self.window.titleVisibility = NSWindowTitleHidden;
  self.window.movableByWindowBackground = YES;
  self.window.contentMinSize = NSMakeSize(400.0, 480.0);
  [self centerWindowButtonsInUnifiedToolbar];
  // AppKit can lay out the title bar again after launch. Align after window
  // updates as well so the first displayed layout does not require a resize.
  for (NSNotificationName name in @[NSWindowDidUpdateNotification, NSWindowDidResizeNotification, NSWindowDidExitFullScreenNotification]) {
    [[NSNotificationCenter defaultCenter] addObserver:self
                                             selector:@selector(centerWindowButtonsInUnifiedToolbar)
                                                 name:name
                                               object:self.window];
  }
}

- (void)applicationWillTerminate:(NSNotification *)notification
{
  if (_navigationMouseMonitor != nil) {
    [NSEvent removeMonitor:_navigationMouseMonitor];
    _navigationMouseMonitor = nil;
  }
}

// Convert the React header center from window coordinates into each native
// button container, accounting for its origin and flipped coordinate system.
- (void)centerWindowButtonsInUnifiedToolbar
{
  const NSWindowButton buttons[] = {
    NSWindowCloseButton,
    NSWindowMiniaturizeButton,
    NSWindowZoomButton,
  };

  for (NSUInteger index = 0; index < sizeof(buttons) / sizeof(buttons[0]); index++) {
    NSButton *button = [self.window standardWindowButton:buttons[index]];
    if (button == nil) {
      continue;
    }

    NSRect buttonFrame = button.frame;
    NSPoint headerCenter = NSMakePoint(0.0, NSHeight(self.window.frame) - ScratchPadToolbarHeight / 2.0);
    NSPoint localCenter = [button.superview convertPoint:headerCenter fromView:nil];
    buttonFrame.origin.y = localCenter.y - NSHeight(buttonFrame) / 2.0;
    // Avoid invalidating the window again when an update is already aligned.
    if (!NSEqualRects(button.frame, buttonFrame)) {
      button.frame = buttonFrame;
    }
  }
}

- (NSURL *)sourceURLForBridge:(RCTBridge *)bridge
{
  return [self bundleURL];
}

- (NSURL *)bundleURL
{
#if DEBUG
  return [[RCTBundleURLProvider sharedSettings] jsBundleURLForBundleRoot:@"index"];
#else
  return [[NSBundle mainBundle] URLForResource:@"main" withExtension:@"jsbundle"];
#endif
}

- (void)applicationWillFinishLaunching:(NSNotification *)notification
{
#if DEBUG
  [[RCTBundleURLProvider sharedSettings] setJsLocation:@"localhost:8084"];
#endif
}

- (IBAction)openSettings:(id)sender
{
  [NSApp activateIgnoringOtherApps:YES];
  [[NSNotificationCenter defaultCenter] postNotificationName:ScratchPadOpenSettingsMenuNotification object:self];
}

- (IBAction)newScratchNote:(id)sender
{
  [NSApp activateIgnoringOtherApps:YES];
  [[NSNotificationCenter defaultCenter] postNotificationName:ScratchPadNewNoteNotification object:self];
}

- (IBAction)putScratchOnShelf:(id)sender
{
  [[NSNotificationCenter defaultCenter] postNotificationName:ScratchPadPutOnShelfNotification object:self];
}

- (IBAction)removeScratchFromShelf:(id)sender
{
  [[NSNotificationCenter defaultCenter] postNotificationName:ScratchPadRemoveFromShelfNotification object:self];
}

- (IBAction)quickOpenScratch:(id)sender
{
  [NSApp activateIgnoringOtherApps:YES];
  [[NSNotificationCenter defaultCenter] postNotificationName:ScratchPadQuickOpenNotification object:self];
}

- (IBAction)navigateBack:(id)sender
{
  [[NSNotificationCenter defaultCenter] postNotificationName:ScratchPadNavigateBackNotification object:self];
}

- (IBAction)navigateForward:(id)sender
{
  [[NSNotificationCenter defaultCenter] postNotificationName:ScratchPadNavigateForwardNotification object:self];
}

- (void)handleShelfStateChanged:(NSNotification *)notification
{
  _isScratchShelved = [notification.userInfo[@"isShelved"] boolValue];
}

- (BOOL)validateMenuItem:(NSMenuItem *)menuItem
{
  if (menuItem.action == @selector(putScratchOnShelf:)) {
    return !_isScratchShelved;
  }

  if (menuItem.action == @selector(removeScratchFromShelf:)) {
    return _isScratchShelved;
  }

  return YES;
}

/// This method controls whether the `concurrentRoot`feature of React18 is turned on or off.
///
/// @see: https://reactjs.org/blog/2022/03/29/react-v18.html
/// @note: This requires to be rendering on Fabric (i.e. on the New Architecture).
/// @return: `true` if the `concurrentRoot` feature is enabled. Otherwise, it returns `false`.
- (BOOL)concurrentRootEnabled
{
#ifdef RN_FABRIC_ENABLED
  return true;
#else
  return false;
#endif
}

@end
