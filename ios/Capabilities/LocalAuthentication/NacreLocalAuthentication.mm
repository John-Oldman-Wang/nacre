// Face ID / Touch ID authentication: LAContext.
//
// This is a capability package, not part of the core: apps that use it must put
// NSFaceIDUsageDescription in their Info.plist, and not every app does authentication.
// So it is compiled into its own framework, embedded only when the project installs
// @nacrejs/local-authentication.
//
// Uses only the header meant for capability packages and doesn't touch the core's internal header
// NacreBridge.h. Its argument macros (NACRE_NUM / NACRE_BOOL) are therefore unavailable, and type
// validation is written in this file: the rule is the same, conversion is done on the JS side,
// this only validates, and a wrong type fills in an error.
//
// The exposed surface:
//   new LAContext()
//   canEvaluatePolicy:error:            synchronous, split into two methods: canEvaluatePolicy()
//                                       returns a boolean, canEvaluatePolicyError() returns the
//                                       out-parameter error (null when authentication is possible)
//   evaluatePolicy:localizedReason:reply:   async, Promise
//   invalidate
//   biometryType (read-only), localizedFallbackTitle, localizedCancelTitle,
//   touchIDAuthenticationAllowableReuseDuration, interactionNotAllowed
#import <Nacre/NacreExtension.h>

#import <Foundation/Foundation.h>
#import <LocalAuthentication/LocalAuthentication.h>

#include <cmath>

namespace nacre_bridge {

// Authentication policies. iOS also has two for companion devices (the watch) since iOS 18,
// not exposed: there's no device at hand to verify them.
NACRE_ENUM_MAP(LocalAuthPolicy, LAPolicy,
               @"deviceOwnerAuthenticationWithBiometrics":
                   @(LAPolicyDeviceOwnerAuthenticationWithBiometrics),
               @"deviceOwnerAuthentication": @(LAPolicyDeviceOwnerAuthentication))

// Which biometric authentication the device supports. opticID never shows up on iPhone, but every
// value that can be read must have a name
NACRE_ENUM_MAP(LocalAuthBiometryType, LABiometryType,
               @"none": @(LABiometryTypeNone),
               @"touchID": @(LABiometryTypeTouchID),
               @"faceID": @(LABiometryTypeFaceID),
               @"opticID": @(LABiometryTypeOpticID))

// ---- Validation ----
// Booleans decoded from JSON are the two CFBoolean singletons; numbers are other NSNumbers
static BOOL IsBoolean(id given) {
  return given == (__bridge id)kCFBooleanTrue || given == (__bridge id)kCFBooleanFalse;
}

static BOOL IsFiniteNumber(id given) {
  if (![given isKindOfClass:NSNumber.class] || IsBoolean(given)) return NO;
  NSNumber* number = (NSNumber*)given;
  return std::isfinite(number.doubleValue);
}

static std::string TypeMessage(NSString* what, NSString* expected) {
  return [NSString stringWithFormat:@"%@ must be %@", what, expected].UTF8String;
}

// ---- Properties ----
static id ReadLocalAuthenticationProperty(id object, NSString* key) {
  if (![object isKindOfClass:LAContext.class]) return nil;
  LAContext* context = (LAContext*)object;
  if ([key isEqualToString:@"biometryType"]) {
    return NameForLocalAuthBiometryType(context.biometryType);
  }
  if ([key isEqualToString:@"localizedFallbackTitle"]) {
    return context.localizedFallbackTitle ?: (id)NSNull.null;
  }
  if ([key isEqualToString:@"localizedCancelTitle"]) {
    return context.localizedCancelTitle ?: (id)NSNull.null;
  }
  if ([key isEqualToString:@"touchIDAuthenticationAllowableReuseDuration"]) {
    return @(context.touchIDAuthenticationAllowableReuseDuration);
  }
  if ([key isEqualToString:@"interactionNotAllowed"]) {
    return context.interactionNotAllowed ? @YES : @NO;
  }
  return nil;
}

static BOOL WriteLocalAuthenticationProperty(id object, NSString* key, id value,
                                             std::string* error) {
  if (![object isKindOfClass:LAContext.class]) return NO;
  LAContext* context = (LAContext*)object;
  BOOL isFallback = [key isEqualToString:@"localizedFallbackTitle"];
  if (isFallback || [key isEqualToString:@"localizedCancelTitle"]) {
    NSString* title = nil;
    if ([value isKindOfClass:NSString.class]) {
      title = (NSString*)value;
    } else if (value != nil && value != NSNull.null) {
      *error = TypeMessage(key, @"a string or null");
      return YES;
    }
    if (isFallback) {
      context.localizedFallbackTitle = title;
    } else {
      context.localizedCancelTitle = title;
    }
    return YES;
  }
  if ([key isEqualToString:@"touchIDAuthenticationAllowableReuseDuration"]) {
    if (!IsFiniteNumber(value)) {
      *error = TypeMessage(key, @"a finite number");
      return YES;
    }
    NSNumber* seconds = (NSNumber*)value;
    // The system itself doesn't block negative numbers (measured: writing -5 reads back -5), and a
    // negative duration means nothing. Values over five minutes aren't blocked: the header says
    // "exceeding it won't make it longer", which is the system's fact
    if (seconds.doubleValue < 0) {
      *error = "touchIDAuthenticationAllowableReuseDuration must not be negative";
      return YES;
    }
    context.touchIDAuthenticationAllowableReuseDuration = seconds.doubleValue;
    return YES;
  }
  if ([key isEqualToString:@"interactionNotAllowed"]) {
    if (!IsBoolean(value)) {
      *error = TypeMessage(key, @"true or false");
      return YES;
    }
    context.interactionNotAllowed = value == (__bridge id)kCFBooleanTrue;
    return YES;
  }
  return NO;
}

// ---- Construction ----
static bool LocalAuthenticationConstruct(const std::string& className, const NacreArgs& args,
                                         nacre::NativeObjectRef* out, std::string* error) {
  if (className != "LAContext") return false;
  *out = {NacreKeep([[LAContext alloc] init]), className};
  return true;
}

static NSString* LocalAuthenticationErrorName(NSError* error);

// The out-parameter NSError -> the fields for JS. The same set as the error evaluatePolicy
// rejects with: name says which kind, code / domain are the system's raw values
static std::string PolicyErrorJSON(NSError* error) {
  NSString* message = error.localizedDescription.length ? error.localizedDescription
                                                        : @"Policy cannot be evaluated";
  NSDictionary* fields = @{
    // Returned NO without an error: the header doesn't promise this can't happen, so provide a
    // recognizable fallback
    @"name": error != nil ? LocalAuthenticationErrorName(error) : @"NSError",
    @"message": message,
    @"code": @(error != nil ? error.code : 0),
    @"domain": error.domain ?: LAErrorDomain,
  };
  NSData* data = [NSJSONSerialization dataWithJSONObject:fields options:0 error:nil];
  NSString* text = data != nil ? [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding]
                               : nil;
  return text != nil ? std::string(text.UTF8String) : "null";
}

// ---- Synchronous methods ----
static bool LocalAuthenticationCallMethod(id object, NSString* sel, const NacreArgs& args,
                                          std::string* out, std::string* error) {
  if (![object isKindOfClass:LAContext.class]) return false;
  LAContext* context = (LAContext*)object;
  *out = "null";
  if ([sel isEqualToString:@"canEvaluatePolicy:"]) {
    LAPolicy policy;
    if (!LocalAuthPolicyFromName(args.value(0), &policy)) {
      *error = EnumError(@"canEvaluatePolicy", args.value(0), NamesForLocalAuthPolicy());
      return true;
    }
    // The out-parameter NSError says "why not", given through canEvaluatePolicyError()
    *out = [context canEvaluatePolicy:policy error:nil] ? "true" : "false";
    return true;
  }
  // The out-parameter half of canEvaluatePolicy:error:. null when authentication is possible,
  // otherwise the error's fields (the JS side builds an Error and returns it, without throwing:
  // "not possible" is a normal answer)
  if ([sel isEqualToString:@"canEvaluatePolicyError:"]) {
    LAPolicy policy;
    if (!LocalAuthPolicyFromName(args.value(0), &policy)) {
      *error = EnumError(@"canEvaluatePolicyError", args.value(0), NamesForLocalAuthPolicy());
      return true;
    }
    NSError* why = nil;
    BOOL can = [context canEvaluatePolicy:policy error:&why];
    *out = can ? "null" : PolicyErrorJSON(why);
    return true;
  }
  if ([sel isEqualToString:@"invalidate"]) {
    [context invalidate];
    return true;
  }
  // evaluatePolicy is the async channel, where a wrong policy could only reject the Promise. The JS
  // side goes through here first to validate the policy, so argument errors are always a
  // synchronously thrown TypeError
  if ([sel isEqualToString:@"nacre:checkPolicy:"]) {
    LAPolicy policy;
    if (!LocalAuthPolicyFromName(args.value(0), &policy)) {
      *error = EnumError(@"evaluatePolicy", args.value(0), NamesForLocalAuthPolicy());
    }
    return true;
  }
  return false;
}

// ---- Authentication ----
// LAError -> err.name. The name is the constant without the LAError prefix plus an Error suffix;
// the raw value is in err.code. Only those that occur on iOS with these two policies are listed;
// the rest are all called NSError
static NSString* LocalAuthenticationErrorName(NSError* error) {
  if (![error.domain isEqualToString:LAErrorDomain]) return @"NSError";
  switch (error.code) {
    case LAErrorAuthenticationFailed: return @"AuthenticationFailedError";
    case LAErrorUserCancel: return @"UserCancelError";
    case LAErrorUserFallback: return @"UserFallbackError";
    case LAErrorSystemCancel: return @"SystemCancelError";
    case LAErrorPasscodeNotSet: return @"PasscodeNotSetError";
    case LAErrorBiometryNotAvailable: return @"BiometryNotAvailableError";
    case LAErrorBiometryNotEnrolled: return @"BiometryNotEnrolledError";
    case LAErrorBiometryLockout: return @"BiometryLockoutError";
    case LAErrorAppCancel: return @"AppCancelError";
    case LAErrorInvalidContext: return @"InvalidContextError";
    case LAErrorNotInteractive: return @"NotInteractiveError";
    default: return @"NSError";
  }
}

static NacreAsyncResult* ArgumentFailure(const std::string& message) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = @"TypeError";
  r.errorMessage = @(message.c_str());
  r.errorCode = 0;
  r.errorDomain = @"";
  return r;
}

static bool LocalAuthenticationCallAsync(id object, const std::string& name,
                                         const std::string& argsJSON,
                                         const std::vector<void*>& argPtrs,
                                         NacreAsyncDone done) {
  if (![object isKindOfClass:LAContext.class]) return false;
  NSString* sel = @(name.c_str());
  if (![sel isEqualToString:@"evaluatePolicy:localizedReason:"]) return false;
  LAContext* context = (LAContext*)object;
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  id policyName = args.count > 0 ? args[0] : nil;
  id reason = args.count > 1 ? args[1] : nil;

  // The JS side has already validated synchronously; this is native code's own floor: in these two
  // cases the system throws NSInvalidArgumentException (measured), and it must not get that far
  LAPolicy policy;
  if (!LocalAuthPolicyFromName(policyName, &policy)) {
    done(ArgumentFailure(EnumError(@"evaluatePolicy", policyName, NamesForLocalAuthPolicy())));
    return true;
  }
  if (![reason isKindOfClass:NSString.class] || [(NSString*)reason length] == 0) {
    done(ArgumentFailure("evaluatePolicy: localizedReason must be a non-empty string"));
    return true;
  }

  // reply is called on a private system queue (measured: not the main thread). done can be called on
  // any thread; going back to the main thread to settle is the core's job. The block captures
  // context, so it isn't released during authentication
  [context evaluatePolicy:policy
          localizedReason:(NSString*)reason
                    reply:^(BOOL success, NSError* error) {
    NacreAsyncResult* r = [NacreAsyncResult new];
    if (success) {
      r.boolValue = YES;
    } else {
      r.isError = YES;
      r.errorName = LocalAuthenticationErrorName(error);
      r.errorMessage = error.localizedDescription.length ? error.localizedDescription
                                                         : @"Authentication failed";
      r.errorCode = error.code;
      r.errorDomain = error.domain ?: LAErrorDomain;
    }
    (void)context;
    done(r);
  }];
  return true;
}

}  // namespace nacre_bridge

// ---- Registration ----
// +load is called automatically when the framework is loaded: always reached once embedded in the
// app, with no code needed in the host.
@interface NacreLocalAuthenticationRegistration : NSObject
@end

@implementation NacreLocalAuthenticationRegistration
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "local-authentication";
  d.classes = {LAContext.class};
  d.read = nacre_bridge::ReadLocalAuthenticationProperty;
  d.write = nacre_bridge::WriteLocalAuthenticationProperty;
  d.call = nacre_bridge::LocalAuthenticationCallMethod;
  d.callAsync = nacre_bridge::LocalAuthenticationCallAsync;
  d.construct = nacre_bridge::LocalAuthenticationConstruct;
  nacre_bridge::NacreRegisterDomain(d);
  // The JS half (the LAContext class) is under this framework's own Builtin/parts/
  nacre_bridge::NacreRegisterBuiltinParts(self);
}
@end
