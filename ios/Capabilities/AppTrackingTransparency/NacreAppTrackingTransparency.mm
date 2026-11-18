// Tracking authorization and the advertising identifier: ATTrackingManager, ASIdentifierManager.
//
// This is a capability package, not part of the core: it is compiled into its own framework,
// embedded only in projects that install @nacrejs/app-tracking-transparency. It is split out
// because once these two system frameworks are linked, the app has to put
// NSUserTrackingUsageDescription (a sentence shown to the user) in its Info.plist, and most apps
// don't need the advertising identifier.
//
// It uses only the header meant for capability packages and doesn't touch the core's internal
// header NacreBridge.h.
//
// Neither class has instances to manage:
//   ATTrackingManager    All members are class-level; it can't be created (the header marks
//                        both init and new unavailable)
//   ASIdentifierManager  Obtained from +sharedManager. Despite the name shared, measured, the
//                        system gives a new object each time; "the same one every time" is
//                        guaranteed on the JS side (see the part)
#import <Nacre/NacreExtension.h>

#import <AdSupport/AdSupport.h>
#import <AppTrackingTransparency/AppTrackingTransparency.h>
#import <Foundation/Foundation.h>

namespace nacre_bridge {

// Authorization status. On the JS side it is a string: the constant without its prefix, with a
// lowercase first letter
NACRE_ENUM_MAP(TrackingAuthorizationStatus, ATTrackingManagerAuthorizationStatus,
               @"notDetermined": @(ATTrackingManagerAuthorizationStatusNotDetermined),
               @"restricted": @(ATTrackingManagerAuthorizationStatusRestricted),
               @"denied": @(ATTrackingManagerAuthorizationStatusDenied),
               @"authorized": @(ATTrackingManagerAuthorizationStatusAuthorized))

// Without this usage description, the system terminates the app the moment authorization is
// requested, and JS can't catch it. The CLI already checks this when generating the project (this
// package's manifest has requires.infoPlist); checking again here is for host projects built by
// hand without the CLI: it turns the termination into an error
static BOOL HasUsageDescription() {
  id text = [NSBundle.mainBundle objectForInfoDictionaryKey:@"NSUserTrackingUsageDescription"];
  return [text isKindOfClass:NSString.class] && ((NSString*)text).length > 0;
}

// ---- ATTrackingManager: the two class-level members ----
static bool AppTrackingClassCall(const std::string& className, NSString* sel,
                                 const NacreArgs& args, std::string* out,
                                 std::string* error) {
  if (className != "ATTrackingManager") return false;

  // @property(class, readonly) trackingAuthorizationStatus
  if ([sel isEqualToString:@"trackingAuthorizationStatus"]) {
    const ATTrackingManagerAuthorizationStatus status =
        ATTrackingManager.trackingAuthorizationStatus;
    NSString* name = NameForTrackingAuthorizationStatus(status);
    if (name == nil) {
      // A value not in the table: a status added by a future system. Don't invent a name for it
      *error = "trackingAuthorizationStatus has a value this runtime does not know (" +
               std::to_string((unsigned long)status) + ")";
      return true;
    }
    // Names are only ASCII letters, so they are concatenated straight into a JSON string
    *out = std::string("\"") + name.UTF8String + "\"";
    return true;
  }

  // +requestTrackingAuthorizationWithCompletionHandler:
  // The argument is the number of the block registered on the JS side; after the system answers,
  // it is called back by that number
  if ([sel isEqualToString:@"requestTrackingAuthorizationWithCompletionHandler:"]) {
    id given = args.value(0);
    if (![given isKindOfClass:NSNumber.class]) {
      *error = "requestTrackingAuthorization: completion must be a block id";
      return true;
    }
    const NSInteger completion = ((NSNumber*)given).integerValue;
    if (!HasUsageDescription()) {
      *error = "requestTrackingAuthorization needs NSUserTrackingUsageDescription in "
               "Info.plist; without it the system terminates the app";
      return true;
    }
    [ATTrackingManager requestTrackingAuthorizationWithCompletionHandler:^(
                           ATTrackingManagerAuthorizationStatus status) {
      NSString* name = NameForTrackingAuthorizationStatus(status);
      // An unrecognized value passes null and the raw value; the JS side rejects the Promise
      NSString* json = name != nil
                           ? [NSString stringWithFormat:@"[\"%@\"]", name]
                           : [NSString stringWithFormat:@"[null,%lu]", (unsigned long)status];
      // The header doesn't say which thread this callback comes on, so go back to the main thread
      // first. NacreCallBlockLater then defers one more turn: when the status is already decided, the
      // system may answer inside the call above, while JS is still midway through calling native code
      dispatch_async(dispatch_get_main_queue(), ^{
        NacreCallBlockLater(completion, json);
      });
    }];
    *out = "null";
    return true;
  }
  return false;
}

// ---- ASIdentifierManager ----
// +sharedManager. In the header it is a class method, not a class property. The JS side calls
// it only once
static bool AppTrackingClassCallObject(const std::string& className, NSString* sel,
                                       const NacreArgs& args, nacre::NativeObjectRef* out,
                                       std::string* error) {
  if (className != "ASIdentifierManager") return false;
  if ([sel isEqualToString:@"sharedManager"]) {
    *out = {NacreKeep([ASIdentifierManager sharedManager]), "ASIdentifierManager"};
    return true;
  }
  return false;
}

static id ReadAppTrackingProperty(id object, NSString* key) {
  if (![object isKindOfClass:ASIdentifierManager.class]) return nil;
  ASIdentifierManager* manager = (ASIdentifierManager*)object;
  // NSUUID can't cross the bridge, so give its string form (uppercase, with hyphens). Without
  // authorization the system gives the all-zero value, which is passed on as is, not turned into
  // null
  if ([key isEqualToString:@"advertisingIdentifier"]) {
    return manager.advertisingIdentifier.UUIDString ?: (id)NSNull.null;
  }
  // advertisingTrackingEnabled isn't bound: deprecated since iOS 14, replaced by
  // trackingAuthorizationStatus above
  return nil;
}

}  // namespace nacre_bridge

// ---- Registration ----
//
// +load is called automatically when the class is loaded: it is always reached once the framework
// is embedded in the app, with no code needed in the host. It sits at the end of the file because
// it takes the addresses of the functions above.
@interface NacreAppTrackingTransparencyDomain : NSObject
@end
@implementation NacreAppTrackingTransparencyDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "app-tracking-transparency";
  d.classes = {ASIdentifierManager.class};
  d.read = nacre_bridge::ReadAppTrackingProperty;
  d.classCall = nacre_bridge::AppTrackingClassCall;
  d.classCallObject = nacre_bridge::AppTrackingClassCallObject;
  nacre_bridge::NacreRegisterDomain(d);
  // The JS half (the definitions of the two classes) is under this framework's own Builtin/parts/
  nacre_bridge::NacreRegisterBuiltinParts(self);
}
@end
