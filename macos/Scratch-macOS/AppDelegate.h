#import <RCTAppDelegate.h>
#import <Cocoa/Cocoa.h>

@interface AppDelegate : RCTAppDelegate

- (IBAction)openSettings:(id)sender;
- (IBAction)newScratchNote:(id)sender;
- (IBAction)putScratchOnShelf:(id)sender;
- (IBAction)removeScratchFromShelf:(id)sender;
- (IBAction)quickOpenScratch:(id)sender;
- (IBAction)navigateBack:(id)sender;
- (IBAction)navigateForward:(id)sender;

@end
