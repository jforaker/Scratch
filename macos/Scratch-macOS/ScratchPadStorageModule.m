#import <Cocoa/Cocoa.h>
#import <React/RCTBridgeModule.h>
#import "Scratch-Swift.h"

@interface ScratchPadStorageModule : NSObject <RCTBridgeModule>
@end

@implementation ScratchPadStorageModule

RCT_EXPORT_MODULE(ScratchPadStorage)

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

// Serial queue: file operations run off the main thread and never interleave.
- (dispatch_queue_t)methodQueue
{
  return dispatch_queue_create("com.scratchstudios.scratch.storage", DISPATCH_QUEUE_SERIAL);
}

#pragma mark - Theme

// The Theme setting ("system", "paper", "night") applied to the whole app, so native
// views resolve the same Paper or Night values as the React Native views.
RCT_EXPORT_METHOD(setTheme:(NSString *)theme)
{
  dispatch_async(dispatch_get_main_queue(), ^{
    [SSTokens applyTheme:theme];
  });
}

#pragma mark - Paths

- (NSURL *)notesDirectoryWithError:(NSError **)error
{
  NSFileManager *fileManager = [NSFileManager defaultManager];
  NSURL *appSupport = [fileManager URLForDirectory:NSApplicationSupportDirectory
                                          inDomain:NSUserDomainMask
                                 appropriateForURL:nil
                                            create:YES
                                             error:error];
  if (!appSupport) {
    return nil;
  }

  // Keep the established on-disk store through the product rename.
  NSURL *notesDir = [[appSupport URLByAppendingPathComponent:@"ScratchPad" isDirectory:YES]
    URLByAppendingPathComponent:@"notes" isDirectory:YES];
  if (![fileManager createDirectoryAtURL:notesDir
             withIntermediateDirectories:YES
                              attributes:nil
                                   error:error]) {
    return nil;
  }

  return notesDir;
}

- (NSURL *)indexURLWithError:(NSError **)error
{
  NSURL *notesDir = [self notesDirectoryWithError:error];
  return [[notesDir URLByDeletingLastPathComponent] URLByAppendingPathComponent:@"index.json"];
}

// IDs are generated in JS as base-36 [a-z0-9]. Anything else is rejected so
// note IDs can never traverse outside the notes directory.
- (BOOL)isValidNoteId:(NSString *)noteId
{
  if (noteId.length == 0 || noteId.length > 64) {
    return NO;
  }
  NSCharacterSet *allowed = [NSCharacterSet alphanumericCharacterSet];
  return [noteId rangeOfCharacterFromSet:allowed.invertedSet].location == NSNotFound;
}

- (NSURL *)noteURLForId:(NSString *)noteId error:(NSError **)error
{
  NSURL *notesDir = [self notesDirectoryWithError:error];
  if (!notesDir) {
    return nil;
  }
  return [notesDir URLByAppendingPathComponent:[noteId stringByAppendingPathExtension:@"md"]];
}

#pragma mark - Index

RCT_EXPORT_METHOD(readIndex:(RCTPromiseResolveBlock)resolve
                  reject:(__unused RCTPromiseRejectBlock)reject)
{
  NSError *error = nil;
  NSURL *indexURL = [self indexURLWithError:&error];
  NSString *json = indexURL
    ? [NSString stringWithContentsOfURL:indexURL encoding:NSUTF8StringEncoding error:NULL]
    : nil;

  // Missing or unreadable index resolves to null; JS rebuilds it from note files.
  resolve(json ?: [NSNull null]);
}

RCT_EXPORT_METHOD(writeIndex:(NSString *)json
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)
{
  NSError *error = nil;
  NSURL *indexURL = [self indexURLWithError:&error];
  if (!indexURL ||
      ![json writeToURL:indexURL atomically:YES encoding:NSUTF8StringEncoding error:&error]) {
    reject(@"write_index_failed", error.localizedDescription ?: @"Could not write index", error);
    return;
  }
  resolve(nil);
}

#pragma mark - Notes

RCT_EXPORT_METHOD(readNote:(NSString *)noteId
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)
{
  if (![self isValidNoteId:noteId]) {
    reject(@"invalid_note_id", [NSString stringWithFormat:@"Invalid note id: %@", noteId], nil);
    return;
  }

  NSError *error = nil;
  NSURL *noteURL = [self noteURLForId:noteId error:&error];
  NSString *content = noteURL
    ? [NSString stringWithContentsOfURL:noteURL encoding:NSUTF8StringEncoding error:NULL]
    : nil;

  resolve(content ?: [NSNull null]);
}

RCT_EXPORT_METHOD(writeNote:(NSString *)noteId
                  content:(NSString *)content
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)
{
  if (![self isValidNoteId:noteId]) {
    reject(@"invalid_note_id", [NSString stringWithFormat:@"Invalid note id: %@", noteId], nil);
    return;
  }

  NSError *error = nil;
  NSURL *noteURL = [self noteURLForId:noteId error:&error];
  if (!noteURL ||
      ![content writeToURL:noteURL atomically:YES encoding:NSUTF8StringEncoding error:&error]) {
    reject(@"write_note_failed", error.localizedDescription ?: @"Could not write note", error);
    return;
  }
  resolve(nil);
}

RCT_EXPORT_METHOD(deleteNote:(NSString *)noteId
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)
{
  if (![self isValidNoteId:noteId]) {
    reject(@"invalid_note_id", [NSString stringWithFormat:@"Invalid note id: %@", noteId], nil);
    return;
  }

  NSError *error = nil;
  NSURL *noteURL = [self noteURLForId:noteId error:&error];
  if (!noteURL) {
    reject(@"delete_note_failed", error.localizedDescription ?: @"Could not resolve note path", error);
    return;
  }

  // Route through Finder's Trash so a permanent delete is still recoverable.
  NSError *removeError = nil;
  if (![[NSFileManager defaultManager] trashItemAtURL:noteURL resultingItemURL:nil error:&removeError]) {
    BOOL alreadyGone = [removeError.domain isEqualToString:NSCocoaErrorDomain] &&
      removeError.code == NSFileNoSuchFileError;
    if (!alreadyGone) {
      reject(@"delete_note_failed", removeError.localizedDescription, removeError);
      return;
    }
  }
  resolve(nil);
}

RCT_EXPORT_METHOD(revealNotesInFinder:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)
{
  NSError *error = nil;
  NSURL *notesDir = [self notesDirectoryWithError:&error];
  if (!notesDir) {
    reject(@"reveal_failed", error.localizedDescription ?: @"Could not resolve notes directory", error);
    return;
  }

  dispatch_async(dispatch_get_main_queue(), ^{
    [[NSWorkspace sharedWorkspace] openURL:notesDir];
    resolve(nil);
  });
}

RCT_EXPORT_METHOD(listNoteFiles:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)
{
  NSError *error = nil;
  NSURL *notesDir = [self notesDirectoryWithError:&error];
  if (!notesDir) {
    reject(@"list_notes_failed", error.localizedDescription ?: @"Could not resolve notes directory", error);
    return;
  }

  NSArray<NSURL *> *files =
    [[NSFileManager defaultManager] contentsOfDirectoryAtURL:notesDir
                                  includingPropertiesForKeys:@[NSURLCreationDateKey, NSURLContentModificationDateKey]
                                                     options:NSDirectoryEnumerationSkipsHiddenFiles
                                                       error:&error];
  if (!files) {
    reject(@"list_notes_failed", error.localizedDescription, error);
    return;
  }

  NSMutableArray *result = [NSMutableArray array];
  for (NSURL *file in files) {
    if (![file.pathExtension isEqualToString:@"md"]) {
      continue;
    }
    NSDate *created = nil;
    NSDate *modified = nil;
    [file getResourceValue:&created forKey:NSURLCreationDateKey error:NULL];
    [file getResourceValue:&modified forKey:NSURLContentModificationDateKey error:NULL];
    [result addObject:@{
      @"id": file.lastPathComponent.stringByDeletingPathExtension,
      @"createdAt": @((long long)((created ?: modified ?: [NSDate date]).timeIntervalSince1970 * 1000)),
      @"updatedAt": @((long long)((modified ?: created ?: [NSDate date]).timeIntervalSince1970 * 1000)),
    }];
  }
  resolve(result);
}

@end
