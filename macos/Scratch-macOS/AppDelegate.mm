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
  
  return [super applicationDidFinishLaunching:notification];
}

- (void)applicationWillTerminate:(NSNotification *)notification
{
  if (_navigationMouseMonitor != nil) {
    [NSEvent removeMonitor:_navigationMouseMonitor];
    _navigationMouseMonitor = nil;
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
