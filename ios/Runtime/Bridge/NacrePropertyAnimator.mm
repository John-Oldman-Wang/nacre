// UIViewPropertyAnimator (with the UIViewAnimating / UIViewImplicitlyAnimating members) and its
// two timing curves, UICubicTimingParameters and UISpringTimingParameters.
//
// Three things are not a plain property or method:
//
// - **Animation blocks are kept, not run.** addAnimations: stores the block; UIKit runs it when the
//   animator becomes active (inside startAnimation, pauseAnimation, setting fractionComplete), or
//   right away if it is already running. The block asks JS on the spot with the internal sync
//   event @animate, carrying the number the JS side filed the function under. The function lives
//   on the JS side next to the wrapper, so an animator that is never started does not leave it
//   behind in a global table. The block holds the animator weakly: the animator holds its blocks.
//
// - **Completion is an event, on every run.** UIKit drops all completion handlers when the
//   animator stops (finishing or stopAnimation:YES), and the animator can be started again. So
//   one completion handler is added per run ("armed") before every call that can make it active,
//   and it fires finish (with the position, which cannot be read back) and then the internal
//   @finished, which the JS side uses to let go of the animator once it is inactive. finish is
//   fired whether or not anyone listens, like WebSocket's close.
//
// - **runningchange comes from KVO** on `running`. It is the only change UIKit makes by itself
//   that the other events don't cover: with pausesOnCompletion, reaching the end pauses it (no
//   completion). The observer is added when the first listener is, and removed with the last.
//
// UIKit raises an Objective-C exception for calls the animator's state does not allow. The ones
// the headers name are checked here first (deterministic message); anything else UIKit raises is
// caught and thrown as InvalidStateError with UIKit's reason.
//
// This domain is registered (the +load at the end of the file).

#import "NacreBridge.h"

#import <objc/runtime.h>

namespace nacre_bridge {

NACRE_ENUM_MAP(ViewAnimationCurve, UIViewAnimationCurve,
               @"easeInOut": @(UIViewAnimationCurveEaseInOut),
               @"easeIn": @(UIViewAnimationCurveEaseIn),
               @"easeOut": @(UIViewAnimationCurveEaseOut),
               @"linear": @(UIViewAnimationCurveLinear))
NACRE_ENUM_MAP(ViewAnimatingState, UIViewAnimatingState,
               @"inactive": @(UIViewAnimatingStateInactive),
               @"active": @(UIViewAnimatingStateActive),
               @"stopped": @(UIViewAnimatingStateStopped))
NACRE_ENUM_MAP(ViewAnimatingPosition, UIViewAnimatingPosition,
               @"end": @(UIViewAnimatingPositionEnd),
               @"start": @(UIViewAnimatingPositionStart),
               @"current": @(UIViewAnimatingPositionCurrent))
NACRE_ENUM_MAP(TimingCurveType, UITimingCurveType,
               @"builtin": @(UITimingCurveTypeBuiltin),
               @"cubic": @(UITimingCurveTypeCubic),
               @"spring": @(UITimingCurveTypeSpring),
               @"composed": @(UITimingCurveTypeComposed))
// Defined in NacreViewAnimation.mm (UIView.animateWithDuration uses the same names)
NACRE_MASK_DECL(ViewAnimationOptions, UIViewAnimationOptions)

static const char kAnimatorClass[] = "UIViewPropertyAnimator";

// "the system refused" in the words of the member that was called
static std::string Refused(NSString* member, NSException* e) {
  return NacreNamedError(@"InvalidStateError",
                         [NSString stringWithFormat:@"%@: the system refused (%@)", member,
                                                    e.reason ?: e.name]);
}

static std::string WrongState(NSString* member, UIViewPropertyAnimator* animator, NSString* need) {
  return NacreNamedError(@"InvalidStateError",
                         [NSString stringWithFormat:@"%@ needs %@; the animator is %@", member, need,
                                                    NameForViewAnimatingState(animator.state)]);
}

// {dx, dy}. Anything missing has been rejected on the JS side; here a wrong shape is 0
static CGVector JSONToVector(id v) {
  if (![v isKindOfClass:NSDictionary.class]) return CGVectorMake(0, 0);
  NSDictionary* d = v;
  return CGVectorMake(SafeNumber(d[@"dx"]), SafeNumber(d[@"dy"]));
}

static BOOL IsTimingCurve(id object) {
  return [object conformsToProtocol:@protocol(UITimingCurveProvider)];
}

// ---- Completion, one per run ----

static const void* kArmedKey = &kArmedKey;

static void EmitFinish(UIViewPropertyAnimator* animator, UIViewAnimatingPosition position) {
  objc_setAssociatedObject(animator, kArmedKey, nil, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  NSString* name = NameForViewAnimatingPosition(position) ?: @"current";
  NacreEmitEventWithJSON(animator, kAnimatorClass, @"finish",
                         [NSString stringWithFormat:@"{\"position\":\"%@\"}", name],
                         "UIViewAnimatingEvent");
  // After finish, in the same order: the JS side lets go of the animator here if it is inactive
  NacreEmitEvent(animator, kAnimatorClass, @"@finished");
}

static void (^CompletionFor(UIViewPropertyAnimator* animator))(UIViewAnimatingPosition) {
  __weak UIViewPropertyAnimator* weak = animator;
  return ^(UIViewAnimatingPosition position) {
    UIViewPropertyAnimator* strong = weak;
    if (strong != nil) EmitFinish(strong, position);
  };
}

// Before every call that can make it active. Adding to an inactive animator is fine: UIKit keeps
// the handler until the animator stops
static void Arm(UIViewPropertyAnimator* animator) {
  if (objc_getAssociatedObject(animator, kArmedKey) != nil) return;
  objc_setAssociatedObject(animator, kArmedKey, @YES, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  [animator addCompletion:CompletionFor(animator)];
}

// stopAnimation:YES drops the handlers without calling them
static void Disarm(UIViewPropertyAnimator* animator) {
  objc_setAssociatedObject(animator, kArmedKey, nil, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
}

// ---- Animation blocks ----

static void (^AnimationBlock(UIViewPropertyAnimator* animator, NSInteger number))(void) {
  __weak UIViewPropertyAnimator* weak = animator;
  return ^{
    UIViewPropertyAnimator* strong = weak;
    if (strong == nil) return;
    NacreEmitEventSync(strong, kAnimatorClass, @"@animate",
                       [NSString stringWithFormat:@"{\"id\":%ld}", (long)number]);
  };
}

}  // namespace nacre_bridge

// ---- runningchange: KVO on `running` ----

static void* kNacreRunningContext = &kNacreRunningContext;
static const void* kNacreRunningObserverKey = &kNacreRunningObserverKey;

@interface NacreAnimatorRunningObserver : NSObject
@end
@implementation NacreAnimatorRunningObserver
- (void)observeValueForKeyPath:(NSString*)keyPath
                      ofObject:(id)object
                        change:(NSDictionary*)change
                       context:(void*)context {
  if (context != kNacreRunningContext) {
    [super observeValueForKeyPath:keyPath ofObject:object change:change context:context];
    return;
  }
  // A notification: deferred by a turn. isRunning can be read back, so nothing is carried
  nacre_bridge::NacreEmitEvent(object, nacre_bridge::kAnimatorClass, @"runningchange");
}
@end

namespace nacre_bridge {

// ---- Properties ----

static id ReadPropertyAnimatorProperty(id object, NSString* key) {
  if ([object isKindOfClass:UIViewPropertyAnimator.class]) {
    UIViewPropertyAnimator* o = (UIViewPropertyAnimator*)object;
    if ([key isEqualToString:@"duration"]) return @(o.duration);
    if ([key isEqualToString:@"delay"]) return @(o.delay);
    if ([key isEqualToString:@"isUserInteractionEnabled"]) return @(o.isUserInteractionEnabled);
    if ([key isEqualToString:@"isManualHitTestingEnabled"]) return @(o.isManualHitTestingEnabled);
    if ([key isEqualToString:@"isInterruptible"]) return @(o.isInterruptible);
    if ([key isEqualToString:@"scrubsLinearly"]) return @(o.scrubsLinearly);
    if ([key isEqualToString:@"pausesOnCompletion"]) return @(o.pausesOnCompletion);
    if ([key isEqualToString:@"flushUpdates"]) return @(o.flushUpdates);
    if ([key isEqualToString:@"state"]) return NameForViewAnimatingState(o.state) ?: NSNull.null;
    if ([key isEqualToString:@"isRunning"]) return @(o.isRunning);
    if ([key isEqualToString:@"isReversed"]) return @(o.isReversed);
    if ([key isEqualToString:@"fractionComplete"]) return @(o.fractionComplete);
    return nil;
  }
  if ([object isKindOfClass:UICubicTimingParameters.class]) {
    UICubicTimingParameters* o = (UICubicTimingParameters*)object;
    if ([key isEqualToString:@"animationCurve"]) {
      return NameForViewAnimationCurve(o.animationCurve) ?: NSNull.null;
    }
    if ([key isEqualToString:@"controlPoint1"]) return PointToJSON(o.controlPoint1);
    if ([key isEqualToString:@"controlPoint2"]) return PointToJSON(o.controlPoint2);
  }
  if ([object isKindOfClass:UISpringTimingParameters.class]) {
    UISpringTimingParameters* o = (UISpringTimingParameters*)object;
    if ([key isEqualToString:@"initialVelocity"]) {
      return @{@"dx": @(o.initialVelocity.dx), @"dy": @(o.initialVelocity.dy)};
    }
  }
  if (IsTimingCurve(object) && [key isEqualToString:@"timingCurveType"]) {
    id<UITimingCurveProvider> curve = object;
    return NameForTimingCurveType(curve.timingCurveType) ?: NSNull.null;
  }
  return nil;
}

static BOOL WritePropertyAnimatorProperty(id object, NSString* key, id value, std::string* error) {
  if (![object isKindOfClass:UIViewPropertyAnimator.class]) return NO;
  UIViewPropertyAnimator* o = (UIViewPropertyAnimator*)object;
  // The header: "Raises if set on an active animator"
  if ([key isEqualToString:@"isUserInteractionEnabled"]) {
    const BOOL on = NACRE_BOOL(value, key);
    if (o.state != UIViewAnimatingStateInactive) {
      *error = WrongState(key, o, @"an inactive animator");
      return YES;
    }
    o.userInteractionEnabled = on;
    return YES;
  }
  if ([key isEqualToString:@"isInterruptible"]) {
    const BOOL on = NACRE_BOOL(value, key);
    if (o.state != UIViewAnimatingStateInactive) {
      *error = WrongState(key, o, @"an inactive animator");
      return YES;
    }
    o.interruptible = on;
    return YES;
  }
  if ([key isEqualToString:@"isManualHitTestingEnabled"]) {
    o.manualHitTestingEnabled = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"scrubsLinearly"]) { o.scrubsLinearly = NACRE_BOOL(value, key); return YES; }
  if ([key isEqualToString:@"pausesOnCompletion"]) {
    o.pausesOnCompletion = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"flushUpdates"]) { o.flushUpdates = NACRE_BOOL(value, key); return YES; }
  if ([key isEqualToString:@"isReversed"]) {
    const BOOL on = NACRE_BOOL(value, key);
    @try {
      o.reversed = on;
    } @catch (NSException* e) {
      *error = Refused(key, e);
    }
    return YES;
  }
  if ([key isEqualToString:@"fractionComplete"]) {
    const double fraction = NACRE_NUM(value, key);
    // Writing it to an inactive animator makes it active (paused): the animation blocks run here
    Arm(o);
    @try {
      o.fractionComplete = fraction;
    } @catch (NSException* e) {
      *error = Refused(key, e);
    }
    return YES;
  }
  return NO;
}

static nacre::NativeObjectRef ReadPropertyAnimatorObjectProperty(id object,
                                                                 const std::string& name) {
  id result = nil;
  if (name == "timingParameters" && [object isKindOfClass:UIViewPropertyAnimator.class]) {
    result = ((UIViewPropertyAnimator*)object).timingParameters;
  } else if (name == "cubicTimingParameters" && IsTimingCurve(object)) {
    result = ((id<UITimingCurveProvider>)object).cubicTimingParameters;
  } else if (name == "springTimingParameters" && IsTimingCurve(object)) {
    result = ((id<UITimingCurveProvider>)object).springTimingParameters;
  } else {
    return {};
  }
  if (result == nil) return {nullptr, "UICubicTimingParameters"};
  const char* cls = [result isKindOfClass:UISpringTimingParameters.class]
                        ? "UISpringTimingParameters"
                        : "UICubicTimingParameters";
  return {NacreKeep(result), cls};
}

// ---- Methods ----

static bool PropertyAnimatorCall(id object, NSString* sel, const NacreArgs& args, std::string* out,
                                 std::string* error) {
  if (![object isKindOfClass:UIViewPropertyAnimator.class]) return false;
  UIViewPropertyAnimator* o = (UIViewPropertyAnimator*)object;
  *out = "null";

  if ([sel isEqualToString:@"startAnimation"]) {
    Arm(o);
    @try { [o startAnimation]; } @catch (NSException* e) { *error = Refused(sel, e); }
    return true;
  }
  if ([sel isEqualToString:@"startAnimationAfterDelay:"]) {
    const NSTimeInterval delay = NACRE_NUM(args.value(0), @"delay");
    Arm(o);
    @try {
      [o startAnimationAfterDelay:delay];
    } @catch (NSException* e) {
      *error = Refused(@"startAnimationAfterDelay", e);
    }
    return true;
  }
  if ([sel isEqualToString:@"pauseAnimation"]) {
    Arm(o);
    @try { [o pauseAnimation]; } @catch (NSException* e) { *error = Refused(sel, e); }
    return true;
  }
  if ([sel isEqualToString:@"stopAnimation:"]) {
    const BOOL withoutFinishing = NACRE_BOOL(args.value(0), @"withoutFinishing");
    @try {
      [o stopAnimation:withoutFinishing];
    } @catch (NSException* e) {
      *error = Refused(@"stopAnimation", e);
      return true;
    }
    // Stopping without finishing drops the completion handlers without calling them
    if (o.state == UIViewAnimatingStateInactive) Disarm(o);
    return true;
  }
  if ([sel isEqualToString:@"finishAnimationAtPosition:"]) {
    id given = args.value(0);
    UIViewAnimatingPosition position;
    if (!ViewAnimatingPositionFromName(given, &position)) {
      *error = EnumError(@"finalPosition", given, NamesForViewAnimatingPosition());
      return true;
    }
    if (o.state != UIViewAnimatingStateStopped) {
      *error = WrongState(@"finishAnimationAtPosition", o,
                          @"a stopped animator (call stopAnimation(false) first)");
      return true;
    }
    @try {
      [o finishAnimationAtPosition:position];
    } @catch (NSException* e) {
      *error = Refused(@"finishAnimationAtPosition", e);
    }
    return true;
  }
  // [number] / [number, delayFactor]. The number is the JS side's; the block asks JS by it
  const BOOL plainAdd = [sel isEqualToString:@"addAnimations:"];
  if (plainAdd || [sel isEqualToString:@"addAnimations:delayFactor:"]) {
    const NSInteger number = NACRE_INT(args.value(0), @"animation");
    const double delayFactor = plainAdd ? 0 : NACRE_NUM(args.value(1), @"delayFactor");
    if (o.state != UIViewAnimatingStateInactive) Arm(o);
    @try {
      if (plainAdd) {
        [o addAnimations:AnimationBlock(o, number)];
      } else {
        [o addAnimations:AnimationBlock(o, number) delayFactor:delayFactor];
      }
    } @catch (NSException* e) {
      *error = Refused(@"addAnimations", e);
    }
    return true;
  }
  // [parameters (object) | null, durationFactor]
  // nacre:ownership-exempt continueAnimationWithTimingParameters:durationFactor: -- UIKit copies the curve; the argument isn't kept
  if ([sel isEqualToString:@"continueAnimationWithTimingParameters:durationFactor:"]) {
    id parameters = args.object(0);
    if (parameters != nil && !IsTimingCurve(parameters)) {
      *error = "continueAnimationWithTimingParameters needs a UICubicTimingParameters, a "
               "UISpringTimingParameters or null";
      return true;
    }
    const double durationFactor = NACRE_NUM(args.value(1), @"durationFactor");
    Arm(o);
    @try {
      [o continueAnimationWithTimingParameters:parameters durationFactor:durationFactor];
    } @catch (NSException* e) {
      *error = Refused(@"continueAnimationWithTimingParameters", e);
    }
    return true;
  }
  *out = "";
  return false;
}

// [duration, delay, options, animations block number]. The animations run inside this call
static bool PropertyAnimatorClassCallObject(const std::string& className, NSString* sel,
                                            const NacreArgs& args, nacre::NativeObjectRef* out,
                                            std::string* error) {
  if (className != kAnimatorClass ||
      ![sel isEqualToString:
                @"runningPropertyAnimatorWithDuration:delay:options:animations:completion:"]) {
    return false;
  }
  const NSTimeInterval duration = NACRE_NUM(args.value(0), @"duration");
  const NSTimeInterval delay = NACRE_NUM(args.value(1), @"delay");
  UIViewAnimationOptions options = 0;
  id bad = nil;
  if (!ViewAnimationOptionsFromNames(args.value(2), &options, &bad)) {
    *error = bad != nil
                 ? EnumError(@"options", bad, NamesForViewAnimationOptions())
                 : [NSString stringWithFormat:
                       @"options needs an array of option names; expected any of: %@",
                       NamesForViewAnimationOptions()].UTF8String;
    return true;
  }
  const NSInteger animations = NACRE_INT(args.value(3), @"animations");
  // The animator doesn't exist yet when the completion is made: it is attached by the variable
  __block __weak UIViewPropertyAnimator* made = nil;
  UIViewPropertyAnimator* animator = nil;
  @try {
    animator = [UIViewPropertyAnimator
        runningPropertyAnimatorWithDuration:duration
                                      delay:delay
                                    options:options
                                 animations:^{
                                   NacreCallBlock(animations, @"[]");
                                 }
                                 completion:^(UIViewAnimatingPosition position) {
                                   UIViewPropertyAnimator* strong = made;
                                   if (strong != nil) EmitFinish(strong, position);
                                 }];
  } @catch (NSException* e) {
    *error = Refused(@"runningPropertyAnimatorWithDuration", e);
    return true;
  }
  made = animator;
  objc_setAssociatedObject(animator, kArmedKey, @YES, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  *out = {NacreKeep(animator), kAnimatorClass};
  return true;
}

// ---- Construction ----

static bool PropertyAnimatorConstruct(const std::string& className, const NacreArgs& args,
                                      nacre::NativeObjectRef* out, std::string* error) {
  // [duration, spec, timingParameters]: spec is {curve} / {controlPoint1, controlPoint2} /
  // {dampingRatio} / null; when it is null, timingParameters (an object) or the default curve
  // UIKit copies the curve (timingParameters is a copy property): the argument isn't kept
  if (className == kAnimatorClass) {
    const NSTimeInterval duration = NACRE_NUM(args.value(0), @"duration");
    id spec = args.value(1);
    NSDictionary* s = [spec isKindOfClass:NSDictionary.class] ? spec : nil;
    UIViewPropertyAnimator* animator = nil;
    if (s[@"curve"] != nil) {
      UIViewAnimationCurve curve;
      if (!ViewAnimationCurveFromName(s[@"curve"], &curve)) {
        *error = EnumError(@"curve", s[@"curve"], NamesForViewAnimationCurve());
        return true;
      }
      animator = [[UIViewPropertyAnimator alloc] initWithDuration:duration
                                                            curve:curve
                                                       animations:nil];
    } else if (s[@"controlPoint1"] != nil) {
      animator = [[UIViewPropertyAnimator alloc]
          initWithDuration:duration
             controlPoint1:JSONToPoint(s[@"controlPoint1"])
             controlPoint2:JSONToPoint(s[@"controlPoint2"])
                animations:nil];
    } else if (s[@"dampingRatio"] != nil) {
      @try {
        animator = [[UIViewPropertyAnimator alloc] initWithDuration:duration
                                                       dampingRatio:SafeNumber(s[@"dampingRatio"])
                                                         animations:nil];
      } @catch (NSException* e) {
        *error = NacreNamedError(@"RangeError",
                                 [NSString stringWithFormat:@"dampingRatio: the system refused (%@)",
                                                            e.reason ?: e.name]);
        return true;
      }
    } else {
      id parameters = args.object(2);
      if (parameters != nil && !IsTimingCurve(parameters)) {
        *error = "timingParameters needs a UICubicTimingParameters or a UISpringTimingParameters";
        return true;
      }
      if (parameters == nil) parameters = [[UICubicTimingParameters alloc]
                                  initWithAnimationCurve:UIViewAnimationCurveEaseInOut];
      animator = [[UIViewPropertyAnimator alloc] initWithDuration:duration
                                                 timingParameters:parameters];
    }
    *out = {NacreKeep(animator), className};
    return true;
  }
  // [spec]: {animationCurve} / {controlPoint1, controlPoint2} / null
  if (className == "UICubicTimingParameters") {
    id spec = args.value(0);
    NSDictionary* s = [spec isKindOfClass:NSDictionary.class] ? spec : nil;
    UICubicTimingParameters* made = nil;
    if (s[@"animationCurve"] != nil) {
      UIViewAnimationCurve curve;
      if (!ViewAnimationCurveFromName(s[@"animationCurve"], &curve)) {
        *error = EnumError(@"animationCurve", s[@"animationCurve"], NamesForViewAnimationCurve());
        return true;
      }
      made = [[UICubicTimingParameters alloc] initWithAnimationCurve:curve];
    } else if (s[@"controlPoint1"] != nil) {
      made = [[UICubicTimingParameters alloc] initWithControlPoint1:JSONToPoint(s[@"controlPoint1"])
                                                      controlPoint2:JSONToPoint(s[@"controlPoint2"])];
    } else {
      made = [[UICubicTimingParameters alloc] init];
    }
    *out = {NacreKeep(made), className};
    return true;
  }
  // [spec]: {dampingRatio, initialVelocity?} / {mass, stiffness, damping, initialVelocity?} /
  // {duration, bounce, initialVelocity?} / null. Missing velocities are zero
  if (className == "UISpringTimingParameters") {
    id spec = args.value(0);
    NSDictionary* s = [spec isKindOfClass:NSDictionary.class] ? spec : nil;
    const CGVector velocity = JSONToVector(s[@"initialVelocity"]);
    UISpringTimingParameters* made = nil;
    @try {
      if (s[@"dampingRatio"] != nil) {
        made = [[UISpringTimingParameters alloc] initWithDampingRatio:SafeNumber(s[@"dampingRatio"])
                                                      initialVelocity:velocity];
      } else if (s[@"mass"] != nil) {
        made = [[UISpringTimingParameters alloc] initWithMass:SafeNumber(s[@"mass"])
                                                    stiffness:SafeNumber(s[@"stiffness"])
                                                      damping:SafeNumber(s[@"damping"])
                                              initialVelocity:velocity];
      } else if (s[@"duration"] != nil) {
        made = [[UISpringTimingParameters alloc] initWithDuration:SafeNumber(s[@"duration"])
                                                           bounce:SafeNumber(s[@"bounce"])
                                                  initialVelocity:velocity];
      } else {
        made = [[UISpringTimingParameters alloc] init];
      }
    } @catch (NSException* e) {
      *error = NacreNamedError(@"RangeError",
                               [NSString stringWithFormat:@"UISpringTimingParameters: the system "
                                                          @"refused (%@)", e.reason ?: e.name]);
      return true;
    }
    *out = {NacreKeep(made), className};
    return true;
  }
  return false;
}

// ---- Events ----

static NacreSubscribed PropertyAnimatorSubscribe(id object, NSString* type, BOOL on,
                                                 std::string* error) {
  if (![object isKindOfClass:UIViewPropertyAnimator.class]) return false;
  // Fired whether or not anyone listens: nothing to switch
  if ([type isEqualToString:@"finish"]) return true;
  if (![type isEqualToString:@"runningchange"]) return NacreSubscribed::UnknownEvent;
  UIViewPropertyAnimator* animator = object;
  NacreAnimatorRunningObserver* observer =
      objc_getAssociatedObject(animator, kNacreRunningObserverKey);
  if (on && observer == nil) {
    observer = [NacreAnimatorRunningObserver new];
    objc_setAssociatedObject(animator, kNacreRunningObserverKey, observer,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    [animator addObserver:observer forKeyPath:@"running" options:0 context:kNacreRunningContext];
  } else if (!on && observer != nil) {
    [animator removeObserver:observer forKeyPath:@"running" context:kNacreRunningContext];
    objc_setAssociatedObject(animator, kNacreRunningObserverKey, nil,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  return true;
}

}  // namespace nacre_bridge

@interface NacrePropertyAnimatorDomain : NSObject
@end
@implementation NacrePropertyAnimatorDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "property-animator";
  d.classes = {UIViewPropertyAnimator.class, UICubicTimingParameters.class,
               UISpringTimingParameters.class};
  d.read = nacre_bridge::ReadPropertyAnimatorProperty;
  d.write = nacre_bridge::WritePropertyAnimatorProperty;
  d.readObject = nacre_bridge::ReadPropertyAnimatorObjectProperty;
  d.call = nacre_bridge::PropertyAnimatorCall;
  d.classCallObject = nacre_bridge::PropertyAnimatorClassCallObject;
  d.construct = nacre_bridge::PropertyAnimatorConstruct;
  d.subscribe = nacre_bridge::PropertyAnimatorSubscribe;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
