// The photo library: picking images from it (PhotosUI's PHPickerViewController group) and saving
// images into it (Photos' PHPhotoLibrary).
//
// This is a capability package compiled into NacrePhotos.framework, not part of the core: saving
// images requires the project to put NSPhotoLibraryAddUsageDescription in its Info.plist, and not
// every app needs it. So it uses only the header meant for capability packages and doesn't touch
// the core's internal header.
//
// Six classes:
//   PHPickerFilter           Which types the picker shows
//   PHPickerConfiguration    The picker's configuration
//   PHPickerViewController   The picker. It is a page, presented and dismissed via the core's
//                            existing presentViewController / dismissViewController
//   PHPickerResult           One selected item
//   NSItemProvider           The provider of one item's content; images are fetched from it
//   PHPhotoLibrary           The photo library. Only the "add" path is bound
//
// The picker runs in the system's own process and the app only gets the items the user selected,
// so picking **needs no photo library permission**. Nothing here uses an API that needs full
// library permission either: that would require the project to add
// NSPhotoLibraryUsageDescription as well.
//
// This PhotosUI group is written in Swift: bad arguments don't throw an ObjC exception but fail an
// assertion and terminate the process, which the bridge's entry guards can't catch. Two cases were
// measured (a command-line probe on macOS): an empty array when combining filters, and creating a
// picker with a negative selectionLimit. Both are stopped before reaching the system.
#import <Nacre/NacreExtension.h>

#import <Photos/Photos.h>
#import <PhotosUI/PhotosUI.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>

// Associated object key: PHPickerViewController -> its delegate. The picker references its
// delegate weakly, so the picker itself holds it through the associated object
static const void* kNacrePhotosPickerDelegateKey = &kNacrePhotosPickerDelegateKey;

// The sentence the project must put in Info.plist. The package manifest
// (packages/photos/nacre-ios.json) declares this requirement, and the CLI checks it when
// generating the project
static NSString* const kAddUsageKey = @"NSPhotoLibraryAddUsageDescription";

// The internal event sent when picking finishes. Events starting with @ aren't dispatched to
// listeners; they go to the handler registered in the part, which takes the results, builds the
// pick event and dispatches it
static NSString* const kPickedInternalEvent = @"@photos-picked";
// The event name on the JS side
static NSString* const kPickedEventName = @"pick";

namespace nacre_bridge {

// ---- Enums ----

NACRE_ENUM_MAP(PickerAssetRepresentationMode, PHPickerConfigurationAssetRepresentationMode,
               @"automatic": @(PHPickerConfigurationAssetRepresentationModeAutomatic),
               @"current": @(PHPickerConfigurationAssetRepresentationModeCurrent),
               @"compatible": @(PHPickerConfigurationAssetRepresentationModeCompatible))

NACRE_ENUM_MAP(PickerSelection, PHPickerConfigurationSelection,
               @"default": @(PHPickerConfigurationSelectionDefault),
               @"ordered": @(PHPickerConfigurationSelectionOrdered),
               @"continuous": @(PHPickerConfigurationSelectionContinuous),
               @"continuousAndOrdered": @(PHPickerConfigurationSelectionContinuousAndOrdered))

NACRE_ENUM_MAP(PickerMode, PHPickerMode,
               @"default": @(PHPickerModeDefault),
               @"compact": @(PHPickerModeCompact))

// Access levels. PHAccessLevelReadWrite is **not in the table**: it is permission to read the
// whole library, which needs another usage description from the project
// (NSPhotoLibraryUsageDescription), while this package declares only the "add" one. Requesting it
// without that sentence makes the system terminate the app
NACRE_ENUM_MAP(PhotoAccessLevel, PHAccessLevel,
               @"addOnly": @(PHAccessLevelAddOnly))

NACRE_ENUM_MAP(PhotoAuthorizationStatus, PHAuthorizationStatus,
               @"notDetermined": @(PHAuthorizationStatusNotDetermined),
               @"restricted": @(PHAuthorizationStatusRestricted),
               @"denied": @(PHAuthorizationStatusDenied),
               @"authorized": @(PHAuthorizationStatusAuthorized),
               @"limited": @(PHAuthorizationStatusLimited))

// ---- Parcels: native objects waiting for JS to take them ----
//
// Two places need to hand native objects to JS where the existing channels can't carry them:
//   - Async call results (NacreAsyncResult) can only be a boolean, JSON or bytes, not an object,
//     while fetching an image has to resolve with a UIImage
//   - An event can carry only one object, while the picker's result is a list of PHPickerResult
// The approach is to store the objects here and hand JS a number, and JS takes them right away by
// number with a synchronous call. Cleared after one take. Used only on the main thread
static NSMutableDictionary<NSNumber*, id>* Parcels() {
  static NSMutableDictionary<NSNumber*, id>* parcels;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ parcels = [NSMutableDictionary dictionary]; });
  return parcels;
}

static NSInteger DepositParcel(id object) {
  static NSInteger next = 0;
  next += 1;
  Parcels()[@(next)] = object;
  return next;
}

static id TakeParcel(id token) {
  if (![token isKindOfClass:NSNumber.class]) return nil;
  id object = Parcels()[token];
  [Parcels() removeObjectForKey:token];
  return object;
}

// ---- Arguments ----
// Type conversion is all done on the JS side; this only validates. The core's NACRE_INT that does
// this is in the internal header, unavailable to capability packages, so this file brings its own
// integer one

// true / false from JSON also decode to NSNumber and must be told apart from numbers
static bool IsBoolean(id value) {
  return [value isKindOfClass:NSNumber.class] &&
         CFGetTypeID((__bridge CFTypeRef)value) == CFBooleanGetTypeID();
}

// An integer not less than 0. Otherwise fill in the error and return false
static bool NonNegativeInteger(id value, NSString* what, NSInteger* out, std::string* error) {
  if (![value isKindOfClass:NSNumber.class] || IsBoolean(value)) {
    *error = [NSString stringWithFormat:@"%@ must be an integer", what].UTF8String;
    return false;
  }
  NSNumber* number = (NSNumber*)value;
  const double asDouble = number.doubleValue;
  if (asDouble != (double)(NSInteger)asDouble) {
    *error = [NSString stringWithFormat:@"%@ must be an integer", what].UTF8String;
    return false;
  }
  if (asDouble < 0) {
    *error = [NSString stringWithFormat:@"%@ must not be negative, got %@", what, number]
                 .UTF8String;
    return false;
  }
  *out = (NSInteger)asDouble;
  return true;
}

// ---- Async results ----

static NacreAsyncResult* Failure(NSString* name, NSString* message, NSInteger code,
                                 NSString* domain) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = name;
  r.errorMessage = message;
  r.errorCode = code;
  r.errorDomain = domain ?: @"";
  return r;
}

static NacreAsyncResult* DoneJSON(id value) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.json = value ?: NSNull.null;
  return r;
}

// Whether Info.plist has the usage description. Without it the system doesn't report an error;
// it terminates the app the moment permission is requested, so check before touching the
// library. The CLI stops projects missing this sentence when generating them; this covers cases
// that bypass the CLI
static NacreAsyncResult* MissingUsageDescription() {
  id text = [NSBundle.mainBundle objectForInfoDictionaryKey:kAddUsageKey];
  if ([text isKindOfClass:NSString.class] && ((NSString*)text).length > 0) return nil;
  return Failure(@"InvalidStateError",
                 [NSString stringWithFormat:
                               @"%@ is missing from Info.plist; add it under ios.infoPlist in "
                               @"nacre.config.json",
                               kAddUsageKey],
                 0, @"");
}

// Errors from saving an image. The two no-permission cases give NotAllowedError, the rest give
// PhotosError, with code and domain passed through as is
static NacreAsyncResult* PhotosFailure(NSError* error, NSString* what) {
  NSString* name = @"PhotosError";
  if ([error.domain isEqualToString:PHPhotosErrorDomain] &&
      (error.code == PHPhotosErrorAccessUserDenied ||
       error.code == PHPhotosErrorAccessRestricted)) {
    name = @"NotAllowedError";
  }
  NSString* detail = error.localizedDescription;
  return Failure(name,
                 detail.length ? [NSString stringWithFormat:@"%@: %@", what, detail]
                               : [NSString stringWithFormat:@"%@ failed", what],
                 error.code, error.domain);
}

}  // namespace nacre_bridge

// ---- The picker's delegate ----
//
// The system calls it when the user finishes picking or taps Cancel (results is an empty array on
// cancel). It doesn't dismiss the picker itself; dismissing is JS's job.
//
// The result is a list of objects an event can't carry, so it is parked and the number goes in
// the event (see Parcels). The delegate is installed from construction and always sends,
// regardless of whether JS subscribed: with no subscribers, the part's handler still takes the
// results, so nothing is left parked
@interface NacrePhotosPickerDelegate : NSObject <PHPickerViewControllerDelegate>
@end

@implementation NacrePhotosPickerDelegate
- (void)picker:(PHPickerViewController*)picker
    didFinishPicking:(NSArray<PHPickerResult*>*)results {
  NSInteger token = nacre_bridge::DepositParcel([results copy] ?: @[]);
  nacre_bridge::NacreEmitEventWithJSON(
      picker, "PHPickerViewController", kPickedInternalEvent,
      [NSString stringWithFormat:@"{\"token\":%ld}", (long)token]);
}
@end

namespace nacre_bridge {

// ---- Properties ----

static id ReadPhotosProperty(id object, NSString* key) {
  if ([object isKindOfClass:PHPickerConfiguration.class]) {
    PHPickerConfiguration* config = (PHPickerConfiguration*)object;
    if ([key isEqualToString:@"selectionLimit"]) return @(config.selectionLimit);
    if ([key isEqualToString:@"preferredAssetRepresentationMode"]) {
      return NameForPickerAssetRepresentationMode(config.preferredAssetRepresentationMode);
    }
    if ([key isEqualToString:@"selection"]) return NameForPickerSelection(config.selection);
    if ([key isEqualToString:@"mode"]) return NameForPickerMode(config.mode);
    return nil;
  }
  if ([object isKindOfClass:NSItemProvider.class]) {
    NSItemProvider* provider = (NSItemProvider*)object;
    if ([key isEqualToString:@"registeredTypeIdentifiers"]) {
      return provider.registeredTypeIdentifiers ?: @[];
    }
    if ([key isEqualToString:@"suggestedName"]) return provider.suggestedName ?: NSNull.null;
    return nil;
  }
  return nil;
}

static BOOL WritePhotosProperty(id object, NSString* key, id value, std::string* error) {
  if (![object isKindOfClass:PHPickerConfiguration.class]) return NO;
  PHPickerConfiguration* config = (PHPickerConfiguration*)object;
  if ([key isEqualToString:@"selectionLimit"]) {
    // A negative number can be stored in the configuration, but creating a picker with it terminates
    // the process, so reject it here
    NSInteger limit = 0;
    if (NonNegativeInteger(value, key, &limit, error)) config.selectionLimit = limit;
    return YES;
  }
  if ([key isEqualToString:@"preferredAssetRepresentationMode"]) {
    PHPickerConfigurationAssetRepresentationMode mode;
    if (!PickerAssetRepresentationModeFromName(value, &mode)) {
      *error = EnumError(key, value, NamesForPickerAssetRepresentationMode());
      return YES;
    }
    config.preferredAssetRepresentationMode = mode;
    return YES;
  }
  if ([key isEqualToString:@"selection"]) {
    PHPickerConfigurationSelection selection;
    if (!PickerSelectionFromName(value, &selection)) {
      *error = EnumError(key, value, NamesForPickerSelection());
      return YES;
    }
    config.selection = selection;
    return YES;
  }
  if ([key isEqualToString:@"mode"]) {
    PHPickerMode mode;
    if (!PickerModeFromName(value, &mode)) {
      *error = EnumError(key, value, NamesForPickerMode());
      return YES;
    }
    config.mode = mode;
    return YES;
  }
  return NO;
}

static nacre::NativeObjectRef ReadPhotosObjectProperty(id object, const std::string& name) {
  if ([object isKindOfClass:PHPickerConfiguration.class]) {
    // A copy property: what reads back isn't the object written but the copy the system stores
    if (name == "filter") {
      return {NacreKeep(((PHPickerConfiguration*)object).filter), "PHPickerFilter"};
    }
    return {};
  }
  if ([object isKindOfClass:PHPickerViewController.class]) {
    // The copy made at construction. Measured: two reads give the same object
    if (name == "configuration") {
      return {NacreKeep(((PHPickerViewController*)object).configuration),
              "PHPickerConfiguration"};
    }
    return {};
  }
  if ([object isKindOfClass:PHPickerResult.class]) {
    if (name == "itemProvider") {
      return {NacreKeep(((PHPickerResult*)object).itemProvider), "NSItemProvider"};
    }
    return {};
  }
  return {};
}

static bool WritePhotosObjectProperty(id object, const std::string& name, id value,
                                      std::string* error) {
  if (![object isKindOfClass:PHPickerConfiguration.class]) return false;
  if (name == "filter") {
    // nil means "show all types"
    if (value != nil && ![value isKindOfClass:PHPickerFilter.class]) {
      *error = "filter needs a PHPickerFilter or null";
      return true;
    }
    ((PHPickerConfiguration*)object).filter = (PHPickerFilter*)value;
    return true;
  }
  return false;
}

// ---- Methods: returning scalars ----
static bool PhotosCallMethod(id object, NSString* sel, const NacreArgs& args,
                             std::string* out, std::string* error) {
  if ([object isKindOfClass:PHPickerFilter.class]) {
    // The system gives a new filter object every time, so this is the only way to compare
    // nacre:ownership-exempt isEqual: —— only compares; doesn't hold
    if ([sel isEqualToString:@"isEqual:"]) {
      *out = [object isEqual:args.object(0)] ? "true" : "false";
      return true;
    }
    return false;
  }
  if ([object isKindOfClass:NSItemProvider.class]) {
    NSItemProvider* provider = (NSItemProvider*)object;
    if ([sel isEqualToString:@"hasItemConformingToTypeIdentifier:"]) {
      id type = args.value(0);
      if (![type isKindOfClass:NSString.class]) {
        *error = "hasItemConformingToTypeIdentifier needs a string";
        return true;
      }
      *out = [provider hasItemConformingToTypeIdentifier:type] ? "true" : "false";
      return true;
    }
    if ([sel isEqualToString:@"canLoadObjectOfClass:"]) {
      // Only UIImage for now. The JS side already checked; this is the native layer's own validation
      if (![args.value(0) isEqual:@"UIImage"]) {
        *error = "canLoadObjectOfClass supports only UIImage for now";
        return true;
      }
      *out = [provider canLoadObjectOfClass:UIImage.class] ? "true" : "false";
      return true;
    }
    return false;
  }
  return false;
}

// ---- Methods: returning native objects ----
// For the runtime's own use: after an image fetch resolves, the part takes the image by number
static bool PhotosCallObject(id object, NSString* sel, const NacreArgs& args,
                             nacre::NativeObjectRef* out, std::string* error) {
  if (![object isKindOfClass:NSItemProvider.class]) return false;
  if ([sel isEqualToString:@"nacre:takeLoadedObject"]) {
    id loaded = TakeParcel(args.value(0));
    if (![loaded isKindOfClass:UIImage.class]) {
      *error = "the loaded object is gone";
      return true;
    }
    *out = {NacreKeep(loaded), "UIImage"};
    return true;
  }
  return false;
}

// ---- Methods: returning arrays of native objects ----
// For the runtime's own use: after picking finishes, the part takes the list of results by number
static bool PhotosCallObjectArray(id object, NSString* sel, const NacreArgs& args,
                                  std::vector<nacre::NativeObjectRef>* out,
                                  std::string* error) {
  if (![object isKindOfClass:PHPickerViewController.class]) return false;
  if ([sel isEqualToString:@"nacre:takeResults"]) {
    id results = TakeParcel(args.value(0));
    if (![results isKindOfClass:NSArray.class]) return true;   // Missing means an empty array
    for (id result in (NSArray*)results) {
      if ([result isKindOfClass:PHPickerResult.class]) {
        out->push_back({NacreKeep(result), "PHPickerResult"});
      }
    }
    return true;
  }
  return false;
}

// ---- Methods: async ----
// done can be called on any thread; going back to the main thread to settle is the core's job
static bool PhotosCallAsync(id object, const std::string& name, const std::string& argsJSON,
                            const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if ([object isKindOfClass:NSItemProvider.class]) {
    if (name != "loadObjectOfClass:completionHandler:") return false;
    NSItemProvider* provider = (NSItemProvider*)object;
    if (![provider canLoadObjectOfClass:UIImage.class]) {
      done(Failure(@"NotSupportedError",
                   @"loadObjectOfClass: this item cannot be loaded as a UIImage; check "
                   @"canLoadObjectOfClass(UIImage) first",
                   0, @""));
      return true;
    }
    // The completion callback comes on the system's own queue. The image goes back to the main thread
    // to be parked first, then the number is resolved to JS, and the part takes it right away by
    // number (see Parcels)
    [provider loadObjectOfClass:UIImage.class
              completionHandler:^(id<NSItemProviderReading> loaded, NSError* loadError) {
                dispatch_async(dispatch_get_main_queue(), ^{
                  if (![(id)loaded isKindOfClass:UIImage.class]) {
                    NSString* detail = loadError.localizedDescription;
                    done(Failure(@"NotReadableError",
                                 detail.length
                                     ? [@"loadObjectOfClass: " stringByAppendingString:detail]
                                     : @"loadObjectOfClass failed",
                                 loadError.code, loadError.domain));
                    return;
                  }
                  done(DoneJSON(@(DepositParcel(loaded))));
                });
              }];
    return true;
  }
  if ([object isKindOfClass:PHPhotoLibrary.class]) {
    PHPhotoLibrary* library = (PHPhotoLibrary*)object;
    if (name == "requestAuthorizationForAccessLevel:handler:") {
      id decoded = DecodeJSON(argsJSON);
      id levelName = [decoded isKindOfClass:NSArray.class] ? [(NSArray*)decoded firstObject] : nil;
      PHAccessLevel level;
      if (!PhotoAccessLevelFromName(levelName, &level)) {
        done(Failure(@"TypeMismatchError",
                     @(EnumError(@"accessLevel", levelName, NamesForPhotoAccessLevel()).c_str()),
                     0, @""));
        return true;
      }
      NacreAsyncResult* missing = MissingUsageDescription();
      if (missing != nil) {
        done(missing);
        return true;
      }
      // If already asked, the system doesn't prompt again and gives back the current status directly
      [PHPhotoLibrary requestAuthorizationForAccessLevel:level
                                                 handler:^(PHAuthorizationStatus status) {
                                                   done(DoneJSON(
                                                       NameForPhotoAuthorizationStatus(status)));
                                                 }];
      return true;
    }
    if (name == "performChanges:completionHandler:") {
      id given = argPtrs.empty() ? nil : (__bridge id)argPtrs[0];
      if (![given isKindOfClass:UIImage.class]) {
        done(Failure(@"TypeMismatchError",
                     @"performChanges: creationRequestForAssetFromImage must be a UIImage", 0,
                     @""));
        return true;
      }
      UIImage* image = (UIImage*)given;
      NacreAsyncResult* missing = MissingUsageDescription();
      if (missing != nil) {
        done(missing);
        return true;
      }
      // Proceed only once "add" permission has been granted. performChanges would also prompt when not
      // yet asked, but which level it requests isn't up to us; the part has already requested "add",
      // so if it isn't authorized by now, the user declined
      PHAuthorizationStatus status =
          [PHPhotoLibrary authorizationStatusForAccessLevel:PHAccessLevelAddOnly];
      if (status != PHAuthorizationStatusAuthorized && status != PHAuthorizationStatusLimited) {
        const BOOL restricted = status == PHAuthorizationStatusRestricted;
        done(Failure(@"NotAllowedError",
                     [NSString stringWithFormat:
                                   @"performChanges: adding to the photo library is not "
                                   @"allowed (authorization status: %@)",
                                   NameForPhotoAuthorizationStatus(status)],
                     restricted ? PHPhotosErrorAccessRestricted : PHPhotosErrorAccessUserDenied,
                     PHPhotosErrorDomain));
        return true;
      }
      // The system runs the block that modifies the library on its own queue, not the main thread, so
      // it can't be JS: the JS side gives "which kind of change", and the block is written here
      [library performChanges:^{
        [PHAssetChangeRequest creationRequestForAssetFromImage:image];
      }
            completionHandler:^(BOOL success, NSError* changeError) {
              if (success) {
                NacreAsyncResult* r = [NacreAsyncResult new];
                r.boolValue = YES;
                done(r);
              } else {
                done(PhotosFailure(changeError, @"performChanges"));
              }
            }];
      return true;
    }
    return false;
  }
  return false;
}

// ---- Construction ----
static bool PhotosConstruct(const std::string& className, const NacreArgs& args,
                            nacre::NativeObjectRef* out, std::string* error) {
  if (className == "PHPickerConfiguration") {
    // init: uses the system photo library, and results don't carry library identifiers.
    // initWithPhotoLibrary: isn't bound: the identifiers it gives are useful only with full library
    // permission
    *out = {NacreKeep([[PHPickerConfiguration alloc] init]), className};
    return true;
  }
  if (className == "PHPickerViewController") {
    id given = args.object(0);
    if (![given isKindOfClass:PHPickerConfiguration.class]) {
      *error = "new PHPickerViewController needs a PHPickerConfiguration";
      return true;
    }
    PHPickerConfiguration* config = (PHPickerConfiguration*)given;
    // The property side already rejects negative numbers; check again here: creating a picker with a
    // negative limit terminates the process
    if (config.selectionLimit < 0) {
      *error = "new PHPickerViewController: selectionLimit must not be negative";
      return true;
    }
    // The picker copies the configuration and doesn't hold the one passed in, so the JS side records
    // no ownership edge
    PHPickerViewController* picker =
        [[PHPickerViewController alloc] initWithConfiguration:config];
    NacrePhotosPickerDelegate* delegate = [NacrePhotosPickerDelegate new];
    objc_setAssociatedObject(picker, kNacrePhotosPickerDelegateKey, delegate,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    picker.delegate = delegate;
    *out = {NacreKeep(picker), className};
    return true;
  }
  if (className == "NSItemProvider") {
    // initWithObject:. Accepts only UIImage for now
    id given = args.object(0);
    if (![given isKindOfClass:UIImage.class]) {
      *error = "new NSItemProvider supports only a UIImage for now";
      return true;
    }
    *out = {NacreKeep([[NSItemProvider alloc] initWithObject:(UIImage*)given]), className};
    return true;
  }
  return false;
}

// ---- Class methods: returning scalars ----
static bool PhotosClassCall(const std::string& className, NSString* sel, const NacreArgs& args,
                            std::string* out, std::string* error) {
  if (className != "PHPhotoLibrary") return false;
  if ([sel isEqualToString:@"authorizationStatusForAccessLevel:"]) {
    PHAccessLevel level;
    id name = args.value(0);
    if (!PhotoAccessLevelFromName(name, &level)) {
      if ([name isEqual:@"readWrite"]) {
        *error = "accessLevel \"readWrite\" is not supported: reading the photo library needs "
                 "a different usage description; expected one of: addOnly. To let the user "
                 "choose photos, use PHPickerViewController, which needs no permission";
      } else {
        *error = EnumError(@"accessLevel", name, NamesForPhotoAccessLevel());
      }
      return true;
    }
    // Only reads the status; never shows the prompt
    NSString* status =
        NameForPhotoAuthorizationStatus([PHPhotoLibrary authorizationStatusForAccessLevel:level]);
    *out = status != nil ? std::string("\"") + status.UTF8String + "\"" : "null";
    return true;
  }
  return false;
}

// ---- Class methods: returning native objects ----
static bool PhotosClassCallObject(const std::string& className, NSString* sel,
                                  const NacreArgs& args, nacre::NativeObjectRef* out,
                                  std::string* error) {
  if (className != "PHPickerFilter") return false;
  const BOOL any = [sel isEqualToString:@"anyFilterMatchingSubfilters:"];
  const BOOL all = [sel isEqualToString:@"allFilterMatchingSubfilters:"];
  if (any || all) {
    // One argument per subfilter
    NSMutableArray<PHPickerFilter*>* subfilters = [NSMutableArray array];
    const NSUInteger count = args.values.count;
    for (NSUInteger i = 0; i < count; i++) {
      id given = args.object(i);
      if (![given isKindOfClass:PHPickerFilter.class]) {
        *error = [NSString stringWithFormat:@"subfilters[%lu] must be a PHPickerFilter",
                                            (unsigned long)i]
                     .UTF8String;
        return true;
      }
      [subfilters addObject:given];
    }
    // An empty array fails an assertion in the system and terminates the process, which can't be
    // caught
    if (subfilters.count == 0) {
      *error = "subfilters needs at least one PHPickerFilter";
      return true;
    }
    // nacre:ownership-exempt anyFilterMatchingSubfilters: —— returns a new filter; subfilters not held
    // nacre:ownership-exempt allFilterMatchingSubfilters: —— same as above
    PHPickerFilter* filter = any ? [PHPickerFilter anyFilterMatchingSubfilters:subfilters]
                                 : [PHPickerFilter allFilterMatchingSubfilters:subfilters];
    *out = {NacreKeep(filter), "PHPickerFilter"};
    return true;
  }
  if ([sel isEqualToString:@"notFilterOfSubfilter:"]) {
    id given = args.object(0);
    if (![given isKindOfClass:PHPickerFilter.class]) {
      *error = "notFilterOfSubfilter needs a PHPickerFilter";
      return true;
    }
    // nacre:ownership-exempt notFilterOfSubfilter: —— returns a new filter; subfilter not held
    *out = {NacreKeep([PHPickerFilter notFilterOfSubfilter:(PHPickerFilter*)given]),
            "PHPickerFilter"};
    return true;
  }
  return false;
}

// ---- Class-level properties ----
static nacre::NativeObjectRef PhotosClassObject(const std::string& className,
                                                const std::string& name) {
  if (className == "PHPhotoLibrary") {
    if (name == "sharedPhotoLibrary") {
      return {NacreKeep(PHPhotoLibrary.sharedPhotoLibrary), "PHPhotoLibrary"};
    }
    return {};
  }
  if (className != "PHPickerFilter") return {};
  PHPickerFilter* filter = nil;
  if (name == "imagesFilter") filter = PHPickerFilter.imagesFilter;
  else if (name == "videosFilter") filter = PHPickerFilter.videosFilter;
  else if (name == "livePhotosFilter") filter = PHPickerFilter.livePhotosFilter;
  else if (name == "depthEffectPhotosFilter") filter = PHPickerFilter.depthEffectPhotosFilter;
  else if (name == "burstsFilter") filter = PHPickerFilter.burstsFilter;
  else if (name == "panoramasFilter") filter = PHPickerFilter.panoramasFilter;
  else if (name == "screenshotsFilter") filter = PHPickerFilter.screenshotsFilter;
  else if (name == "screenRecordingsFilter") filter = PHPickerFilter.screenRecordingsFilter;
  else if (name == "cinematicVideosFilter") filter = PHPickerFilter.cinematicVideosFilter;
  else if (name == "slomoVideosFilter") filter = PHPickerFilter.slomoVideosFilter;
  else if (name == "timelapseVideosFilter") filter = PHPickerFilter.timelapseVideosFilter;
  else if (name == "spatialMediaFilter") filter = PHPickerFilter.spatialMediaFilter;
  if (filter == nil) return {};
  return {NacreKeep(filter), "PHPickerFilter"};
}

// ---- Subscriptions ----
// Only the picker's own event is claimed. The delegate is installed from construction, so there's
// nothing to switch here.
// Other names (the page's dismiss events, appear and disappear, the runtime's own @dismissed) are
// never claimed and are left to the core and other domains: the picker is an ordinary page
static NacreSubscribed PhotosSetSubscription(id object, NSString* type, BOOL on, std::string* error) {
  if (![object isKindOfClass:PHPickerViewController.class]) return false;
  return [type isEqualToString:kPickedEventName];
}

}  // namespace nacre_bridge

// ---- Registration ----
//
// +load is called automatically when the framework is loaded: when a project installs
// @nacrejs/photos, the generated project embeds this framework, with no code needed in the host.
@interface NacrePhotosRegistration : NSObject
@end

@implementation NacrePhotosRegistration
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "photos";
  d.classes = {PHPickerFilter.class,   PHPickerConfiguration.class,
               PHPickerViewController.class, PHPickerResult.class,
               NSItemProvider.class,   PHPhotoLibrary.class};
  d.read = nacre_bridge::ReadPhotosProperty;
  d.write = nacre_bridge::WritePhotosProperty;
  d.readObject = nacre_bridge::ReadPhotosObjectProperty;
  d.writeObject = nacre_bridge::WritePhotosObjectProperty;
  d.call = nacre_bridge::PhotosCallMethod;
  d.callObject = nacre_bridge::PhotosCallObject;
  d.callObjectArray = nacre_bridge::PhotosCallObjectArray;
  d.callAsync = nacre_bridge::PhotosCallAsync;
  d.construct = nacre_bridge::PhotosConstruct;
  d.classCall = nacre_bridge::PhotosClassCall;
  d.classCallObject = nacre_bridge::PhotosClassCallObject;
  d.classObject = nacre_bridge::PhotosClassObject;
  d.subscribe = nacre_bridge::PhotosSetSubscription;
  nacre_bridge::NacreRegisterDomain(d);
  // The JS half (six classes) is under this framework's own Builtin/parts/
  nacre_bridge::NacreRegisterBuiltinParts(self);
}
@end
