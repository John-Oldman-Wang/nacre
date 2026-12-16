// Gesture recognizers: the base class UIGestureRecognizer, seven subclasses (tap, long press, pan,
// pinch, rotation, swipe, screen-edge pan), and the three UIView members that attach/detach
// recognizers.
//
// One domain per file, holding its branches on every channel; each entry point returns whether it
// claims the call. This domain is **registered** (the +load at the end of the file, see
// NacreRegisterDomain in NacreExtension.h): the core dispatcher, the internal header and
// NacreRuntime.mm do not know about it, so every function here is static. Events go out through
// NacreEmitEventWithJSON.

#import "NacreBridge.h"

#import <objc/runtime.h>

// Associated-object key: recognizer -> NacreGestureTarget.
// A recognizer's addTarget:action: does not hold the target, so this association keeps it alive
static const void* kNacreGestureTargetKey = &kNacreGestureTargetKey;
// Recognizer -> NacreGestureDelegate. The delegate property is weak; this association keeps it
// alive
static const void* kNacreGestureDelegateKey = &kNacreGestureDelegateKey;

// The gesture recognizer's delegate: the two things the system asks on the spot.
//   should it begin        → dispatch a cancelable beforebegin synchronously;
//                            preventDefault means it does not begin
//   may they run together  → look up the recognizesSimultaneouslyWith table, without entering JS
// Installed on recognizers whose delegate is empty (the ones JS created itself) and, as a
// forwarding proxy, on UINavigationController's built-in gesture recognizers. UIKit's scroll view
// recognizers must keep the scroll view as delegate and crash if it is replaced, so on those an
// error is still reported.
@interface NacreGestureDelegate : NSObject <UIGestureRecognizerDelegate>
@property(nonatomic) BOOL asksBegin;
// Weak references: a recognizer is held by the view it is on; this table holds nothing extra
@property(nonatomic, strong) NSHashTable<UIGestureRecognizer*>* simultaneous;
@property(nonatomic, weak) id<UIGestureRecognizerDelegate> fallback;
@property(nonatomic, weak) UINavigationController* navOwner;
@end

// The gesture trampoline: the runtime acts as the target itself and only records which event names
// are subscribed. The recognizer holds it through the associated object; it has no reference back
// to the recognizer, so there is no cycle
@interface NacreGestureTarget : NSObject
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
- (void)fire:(UIGestureRecognizer*)sender;
@end

namespace nacre_bridge {

// No recognized: in the header it is `Recognized = Ended`, one value with two names. The primary
// name is the side being assigned, the same rule as UIStackViewAlignment's top / leading
NACRE_ENUM_MAP(GestureState, UIGestureRecognizerState,
               @"possible": @(UIGestureRecognizerStatePossible),
               @"began": @(UIGestureRecognizerStateBegan),
               @"changed": @(UIGestureRecognizerStateChanged),
               @"ended": @(UIGestureRecognizerStateEnded),
               @"cancelled": @(UIGestureRecognizerStateCancelled),
               @"failed": @(UIGestureRecognizerStateFailed))

// Event names are the state names. Only these four states call the action (the header's line on
// failed says "the action method will not be called"), so there are only these four events
static NSString* GestureEventNameForState(UIGestureRecognizerState state) {
  switch (state) {
    case UIGestureRecognizerStateBegan: return @"began";
    case UIGestureRecognizerStateChanged: return @"changed";
    case UIGestureRecognizerStateEnded: return @"ended";
    case UIGestureRecognizerStateCancelled: return @"cancelled";
    default: return nil;
  }
}
static NSString* const kGestureEventNames = @"began / changed / ended / cancelled";

// Three bitmasks, all string arrays on the JS side. The names carry a Gesture prefix: the functions
// this macro defines are not static, and if another domain also builds a table for UIRectEdge the
// names must not collide
NACRE_MASK_MAP(GestureSwipeDirection, UISwipeGestureRecognizerDirection,
               @"right": @(UISwipeGestureRecognizerDirectionRight),
               @"left": @(UISwipeGestureRecognizerDirectionLeft),
               @"up": @(UISwipeGestureRecognizerDirectionUp),
               @"down": @(UISwipeGestureRecognizerDirectionDown))

// No all: it is the four bits ORed together, not a fifth bit. Listing all four edges is the same
// thing
NACRE_MASK_MAP(GestureRectEdge, UIRectEdge,
               @"top": @(UIRectEdgeTop),
               @"left": @(UIRectEdgeLeft),
               @"bottom": @(UIRectEdgeBottom),
               @"right": @(UIRectEdgeRight))

NACRE_MASK_MAP(GestureScrollTypeMask, UIScrollTypeMask,
               @"discrete": @(UIScrollTypeMaskDiscrete),
               @"continuous": @(UIScrollTypeMaskContinuous))

// Which JS class wraps this recognizer. It goes by "the nearest public superclass", so the system's
// own recognizers are covered too: a scroll view's pan recognizer is
// UIScrollViewPanGestureRecognizer (a private subclass of UIPanGestureRecognizer) and reads as
// UIPanGestureRecognizer.
// Subclasses must come before their superclasses: screen-edge pan is a subclass of pan
static const char* GestureClassName(UIGestureRecognizer* recognizer) {
  if ([recognizer isKindOfClass:UIScreenEdgePanGestureRecognizer.class]) {
    return "UIScreenEdgePanGestureRecognizer";
  }
  if ([recognizer isKindOfClass:UIPanGestureRecognizer.class]) {
    return "UIPanGestureRecognizer";
  }
  if ([recognizer isKindOfClass:UIPinchGestureRecognizer.class]) {
    return "UIPinchGestureRecognizer";
  }
  if ([recognizer isKindOfClass:UIRotationGestureRecognizer.class]) {
    return "UIRotationGestureRecognizer";
  }
  if ([recognizer isKindOfClass:UISwipeGestureRecognizer.class]) {
    return "UISwipeGestureRecognizer";
  }
  if ([recognizer isKindOfClass:UITapGestureRecognizer.class]) {
    return "UITapGestureRecognizer";
  }
  if ([recognizer isKindOfClass:UILongPressGestureRecognizer.class]) {
    return "UILongPressGestureRecognizer";
  }
  // Those without a public superclass (UIHoverGestureRecognizer, a few private ones inside scroll
  // views) land here and are wrapped as the base class
  return "UIGestureRecognizer";
}

// Which JS class this recognizer's events are built with: the three kinds with their own values
// each have a class; the rest use the base class
static const char* GestureEventClassName(UIGestureRecognizer* recognizer) {
  if ([recognizer isKindOfClass:UIPanGestureRecognizer.class]) return "UIPanGestureRecognizerEvent";
  if ([recognizer isKindOfClass:UIPinchGestureRecognizer.class]) {
    return "UIPinchGestureRecognizerEvent";
  }
  if ([recognizer isKindOfClass:UIRotationGestureRecognizer.class]) {
    return "UIRotationGestureRecognizerEvent";
  }
  return "UIGestureRecognizerEvent";
}

// A point in an event payload. Same format as location: six decimal places, null when not finite
static NSString* GesturePointJSON(CGPoint p) {
  return (isfinite(p.x) && isfinite(p.y))
             ? [NSString stringWithFormat:@"{\"x\":%.6f,\"y\":%.6f}", p.x, p.y]
             : @"null";
}

static NSString* GestureNumberJSON(CGFloat n) {
  return isfinite(n) ? [NSString stringWithFormat:@"%.17g", (double)n] : @"null";
}

}  // namespace nacre_bridge

// The gesture trampoline. Same approach as control events: the runtime acts as the target itself,
// **holds no JS functions**, and only records which event names are subscribed.
//
// Events carry location and numberOfTouches because they cannot be read back later: the header says
// the action is called on "the next run loop turn" and the recognizer resets to possible right
// after, and our event is deferred another turn on top of that. By the time JS gets the event, the
// recognizer's state and touches have already been cleared.
//
// Continuous gestures carry their own values for the same reason, each by class:
//   pan (including screen-edge pan)  translation, velocity: both points, in the
//                                    coordinate space of the recognizer's view
//   pinch                            scale, velocity
//   rotation                         rotation, velocity
// Swipe is a discrete gesture and only has location and numberOfTouches.
@implementation NacreGestureTarget

- (void)fire:(UIGestureRecognizer*)sender {
  NSString* type = nacre_bridge::GestureEventNameForState(sender.state);
  if (type == nil || ![self.types containsObject:type]) return;
  // The location is in the coordinate space of the recognizer's view. For another coordinate space,
  // use convertPoint on the JS side
  NSMutableString* json = [NSMutableString
      stringWithFormat:@"{\"location\":%@,\"numberOfTouches\":%lu",
                       nacre_bridge::GesturePointJSON([sender locationInView:sender.view]),
                       (unsigned long)sender.numberOfTouches];
  if ([sender isKindOfClass:UIPanGestureRecognizer.class]) {
    UIPanGestureRecognizer* pan = (UIPanGestureRecognizer*)sender;
    [json appendFormat:@",\"translation\":%@,\"velocity\":%@",
                       nacre_bridge::GesturePointJSON([pan translationInView:pan.view]),
                       nacre_bridge::GesturePointJSON([pan velocityInView:pan.view])];
  } else if ([sender isKindOfClass:UIPinchGestureRecognizer.class]) {
    UIPinchGestureRecognizer* pinch = (UIPinchGestureRecognizer*)sender;
    [json appendFormat:@",\"scale\":%@,\"velocity\":%@",
                       nacre_bridge::GestureNumberJSON(pinch.scale),
                       nacre_bridge::GestureNumberJSON(pinch.velocity)];
  } else if ([sender isKindOfClass:UIRotationGestureRecognizer.class]) {
    UIRotationGestureRecognizer* turn = (UIRotationGestureRecognizer*)sender;
    [json appendFormat:@",\"rotation\":%@,\"velocity\":%@",
                       nacre_bridge::GestureNumberJSON(turn.rotation),
                       nacre_bridge::GestureNumberJSON(turn.velocity)];
  }
  [json appendString:@"}"];
  nacre_bridge::NacreEmitEventWithJSON(sender, nacre_bridge::GestureClassName(sender), type, json,
                                       nacre_bridge::GestureEventClassName(sender));
}

@end

@implementation NacreGestureDelegate

+ (BOOL)isNavPopRecognizer:(UIGestureRecognizer*)recognizer forNav:(UINavigationController*)nav {
  if (nav == nil || recognizer == nil) return NO;
  if (recognizer == nav.interactivePopGestureRecognizer) return YES;
  if ([nav respondsToSelector:@selector(interactiveContentPopGestureRecognizer)] &&
      recognizer == nav.interactiveContentPopGestureRecognizer) {
    return YES;
  }
  return NO;
}

- (BOOL)respondsToSelector:(SEL)aSelector {
  if ([super respondsToSelector:aSelector]) return YES;
  return [self.fallback respondsToSelector:aSelector];
}

- (id)forwardingTargetForSelector:(SEL)aSelector {
  if (![super respondsToSelector:aSelector] && [self.fallback respondsToSelector:aSelector]) {
    return self.fallback;
  }
  return [super forwardingTargetForSelector:aSelector];
}

- (BOOL)gestureRecognizer:(UIGestureRecognizer*)recognizer shouldReceiveTouch:(UITouch*)touch {
  UINavigationController* nav = self.navOwner;
  if ([NacreGestureDelegate isNavPopRecognizer:recognizer forNav:nav] &&
      nacre_bridge::NacreNavKeepsPopWhenBarHidden(nav) && nav.isNavigationBarHidden) {
    return nav.viewControllers.count > 1 && nav.transitionCoordinator == nil;
  }
  if ([self.fallback respondsToSelector:@selector(gestureRecognizer:shouldReceiveTouch:)]) {
    return [self.fallback gestureRecognizer:recognizer shouldReceiveTouch:touch];
  }
  return YES;
}

// Whether to begin: check navigation pop policy / system fallback first, then dispatch a
// cancelable beforebegin synchronously, carrying the touches at this moment
- (BOOL)gestureRecognizerShouldBegin:(UIGestureRecognizer*)recognizer {
  UINavigationController* nav = self.navOwner;
  if (nav != nil) {
    if ([NacreGestureDelegate isNavPopRecognizer:recognizer forNav:nav]) {
      if (nav.viewControllers.count <= 1 || nav.transitionCoordinator != nil) {
        return NO;
      }
      if (nav.isNavigationBarHidden) {
        if (!nacre_bridge::NacreNavKeepsPopWhenBarHidden(nav)) {
          return NO;
        }
      } else if ([self.fallback respondsToSelector:@selector(gestureRecognizerShouldBegin:)]) {
        if (![self.fallback gestureRecognizerShouldBegin:recognizer]) {
          return NO;
        }
      }
    } else if ([self.fallback respondsToSelector:@selector(gestureRecognizerShouldBegin:)]) {
      if (![self.fallback gestureRecognizerShouldBegin:recognizer]) {
        return NO;
      }
    }
  }
  if (!self.asksBegin) return YES;
  NSString* json = [NSString
      stringWithFormat:@"{\"location\":%@,\"numberOfTouches\":%lu}",
                       nacre_bridge::GesturePointJSON([recognizer locationInView:recognizer.view]),
                       (unsigned long)recognizer.numberOfTouches];
  return !nacre_bridge::NacreEmitEventSync(recognizer, nacre_bridge::GestureClassName(recognizer),
                                           @"beforebegin", json, "UIGestureRecognizerEvent");
}

// Whether it can recognize together with another: yes if it is in the table, or if the original
// system delegate permits it. UIKit asks both delegates, and if either says yes they run together.
- (BOOL)gestureRecognizer:(UIGestureRecognizer*)recognizer
    shouldRecognizeSimultaneouslyWithGestureRecognizer:(UIGestureRecognizer*)other {
  if ([self.simultaneous containsObject:other]) return YES;
  if ([self.fallback
          respondsToSelector:@selector(gestureRecognizer:shouldRecognizeSimultaneouslyWithGestureRecognizer:)]) {
    return [self.fallback gestureRecognizer:recognizer
        shouldRecognizeSimultaneouslyWithGestureRecognizer:other];
  }
  return NO;
}

@end

namespace nacre_bridge {

// ---- Construction ----
// The base class has no constructor: UIGestureRecognizer by itself recognizes no gesture
static bool GestureConstruct(const std::string& className, const NacreArgs& args,
                             nacre::NativeObjectRef* out, std::string* error) {
  UIGestureRecognizer* recognizer = nil;
  if (className == "UITapGestureRecognizer") {
    recognizer = [[UITapGestureRecognizer alloc] init];
  } else if (className == "UILongPressGestureRecognizer") {
    recognizer = [[UILongPressGestureRecognizer alloc] init];
  } else if (className == "UIPanGestureRecognizer") {
    recognizer = [[UIPanGestureRecognizer alloc] init];
  } else if (className == "UIPinchGestureRecognizer") {
    recognizer = [[UIPinchGestureRecognizer alloc] init];
  } else if (className == "UIRotationGestureRecognizer") {
    recognizer = [[UIRotationGestureRecognizer alloc] init];
  } else if (className == "UISwipeGestureRecognizer") {
    recognizer = [[UISwipeGestureRecognizer alloc] init];
  } else if (className == "UIScreenEdgePanGestureRecognizer") {
    recognizer = [[UIScreenEdgePanGestureRecognizer alloc] init];
  }
  if (recognizer == nil) return false;
  *out = {NacreKeep(recognizer), className};
  return true;
}

static UINavigationController* OwningNavigationController(UIGestureRecognizer* recognizer) {
  UIResponder* responder = recognizer.view.nextResponder;
  if (![responder isKindOfClass:UINavigationController.class]) return nil;
  UINavigationController* nav = (UINavigationController*)responder;
  if (recognizer == nav.interactivePopGestureRecognizer ||
      ([nav respondsToSelector:@selector(interactiveContentPopGestureRecognizer)] &&
       recognizer == nav.interactiveContentPopGestureRecognizer) ||
      recognizer == nav.barHideOnSwipeGestureRecognizer ||
      recognizer == nav.barHideOnTapGestureRecognizer) {
    return nav;
  }
  return nil;
}

// ---- Delegate ----
// Get the delegate we installed on this recognizer, installing one if there is none (or wrapping
// the system delegate on supported UINavigationController gestures). When the delegate belongs to
// another UIKit view (for example a scroll view's built-in pan), fill in error and return nil.
static NacreGestureDelegate* GestureDelegateFor(UIGestureRecognizer* recognizer, NSString* what,
                                                std::string* error) {
  NacreGestureDelegate* mine = objc_getAssociatedObject(recognizer, kNacreGestureDelegateKey);
  if (mine != nil && recognizer.delegate == mine) return mine;
  id<UIGestureRecognizerDelegate> existing = recognizer.delegate;
  UINavigationController* nav = existing != nil ? OwningNavigationController(recognizer) : nil;
  if (existing != nil && nav == nil) {
    if (error != nullptr) {
      *error = [NSString stringWithFormat:
          @"%@ is only available on gesture recognizers you create or navigation controller "
          @"recognizers: this one belongs to UIKit (for example a scroll view's built-in pan) "
          @"and its delegate cannot be replaced", what]
                   .UTF8String;
    }
    return nil;
  }
  mine = [NacreGestureDelegate new];
  mine.simultaneous = [NSHashTable weakObjectsHashTable];
  mine.fallback = existing;
  mine.navOwner = nav;
  objc_setAssociatedObject(recognizer, kNacreGestureDelegateKey, mine,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  recognizer.delegate = mine;
  return mine;
}

// When no feature needs our proxy any more, restore the original system delegate (or nil)
static void GestureDelegateTrim(UIGestureRecognizer* recognizer) {
  NacreGestureDelegate* mine = objc_getAssociatedObject(recognizer, kNacreGestureDelegateKey);
  if (mine == nil) return;
  BOOL keepForNav = mine.navOwner != nil && NacreNavKeepsPopWhenBarHidden(mine.navOwner) &&
                    [NacreGestureDelegate isNavPopRecognizer:recognizer forNav:mine.navOwner];
  if (mine.asksBegin || mine.simultaneous.count > 0 || keepForNav) return;
  if (recognizer.delegate == mine) recognizer.delegate = mine.fallback;
  objc_setAssociatedObject(recognizer, kNacreGestureDelegateKey, nil,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
}

void NacreGestureSyncNavProxy(UINavigationController* nav) {
  if (nav == nil) return;
  BOOL keeps = NacreNavKeepsPopWhenBarHidden(nav);
  NSMutableArray<UIGestureRecognizer*>* targets = [NSMutableArray array];
  if (nav.interactivePopGestureRecognizer != nil) {
    [targets addObject:nav.interactivePopGestureRecognizer];
  }
  if ([nav respondsToSelector:@selector(interactiveContentPopGestureRecognizer)] &&
      nav.interactiveContentPopGestureRecognizer != nil) {
    [targets addObject:nav.interactiveContentPopGestureRecognizer];
  }
  for (UIGestureRecognizer* r in targets) {
    if (keeps) {
      GestureDelegateFor(r, @"keepsInteractivePopGestureWhenBarHidden", nullptr);
    } else {
      GestureDelegateTrim(r);
    }
  }
}

// ---- Subscription ----
// Lazy: addTarget when the first event name gets a listener, removeTarget when the last one goes
// away.
// A recognizer with no listeners still recognizes (and still cancels the view's touches according
// to cancelsTouchesInView); that is UIKit's business and does not depend on whether anyone is
// listening
static NacreSubscribed GestureSetSubscription(id object, NSString* type, BOOL on, std::string* error) {
  if (![object isKindOfClass:UIGestureRecognizer.class]) return false;
  UIGestureRecognizer* recognizer = (UIGestureRecognizer*)object;
  if ([type isEqualToString:@"beforebegin"]) {
    if (on) {
      NacreGestureDelegate* mine = GestureDelegateFor(recognizer, @"beforebegin", error);
      if (mine != nil) mine.asksBegin = YES;
    } else {
      NacreGestureDelegate* mine = objc_getAssociatedObject(recognizer, kNacreGestureDelegateKey);
      mine.asksBegin = NO;
      GestureDelegateTrim(recognizer);
    }
    return true;
  }
  if (![@[@"began", @"changed", @"ended", @"cancelled"] containsObject:type]) {
    return NacreSubscribed::UnknownEvent;
  }
  NacreGestureTarget* hop = objc_getAssociatedObject(recognizer, kNacreGestureTargetKey);
  if (on) {
    if (hop == nil) {
      hop = [NacreGestureTarget new];
      hop.types = [NSMutableSet set];
      [recognizer addTarget:hop action:@selector(fire:)];
      objc_setAssociatedObject(recognizer, kNacreGestureTargetKey, hop,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    [hop.types addObject:type];
  } else if (hop != nil) {
    [hop.types removeObject:type];
    if (hop.types.count == 0) {
      [recognizer removeTarget:hop action:@selector(fire:)];
      objc_setAssociatedObject(recognizer, kNacreGestureTargetKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
  }
  return true;
}

// ---- Properties ----
static id ReadGestureProperty(id object, NSString* key) {
  if (![object isKindOfClass:UIGestureRecognizer.class]) return nil;
  UIGestureRecognizer* r = (UIGestureRecognizer*)object;
  if ([key isEqualToString:@"state"]) return NameForGestureState(r.state);
  if ([key isEqualToString:@"isEnabled"]) return @(r.isEnabled);
  if ([key isEqualToString:@"cancelsTouchesInView"]) return @(r.cancelsTouchesInView);
  if ([key isEqualToString:@"delaysTouchesBegan"]) return @(r.delaysTouchesBegan);
  if ([key isEqualToString:@"delaysTouchesEnded"]) return @(r.delaysTouchesEnded);
  if ([key isEqualToString:@"numberOfTouches"]) return @(r.numberOfTouches);

  if ([r isKindOfClass:UITapGestureRecognizer.class]) {
    UITapGestureRecognizer* tap = (UITapGestureRecognizer*)r;
    if ([key isEqualToString:@"numberOfTapsRequired"]) return @(tap.numberOfTapsRequired);
    if ([key isEqualToString:@"numberOfTouchesRequired"]) {
      return @(tap.numberOfTouchesRequired);
    }
  }
  if ([r isKindOfClass:UILongPressGestureRecognizer.class]) {
    UILongPressGestureRecognizer* press = (UILongPressGestureRecognizer*)r;
    if ([key isEqualToString:@"minimumPressDuration"]) return @(press.minimumPressDuration);
    if ([key isEqualToString:@"allowableMovement"]) return @(press.allowableMovement);
    if ([key isEqualToString:@"numberOfTapsRequired"]) return @(press.numberOfTapsRequired);
    if ([key isEqualToString:@"numberOfTouchesRequired"]) {
      return @(press.numberOfTouchesRequired);
    }
  }
  if ([r isKindOfClass:UIPanGestureRecognizer.class]) {
    UIPanGestureRecognizer* pan = (UIPanGestureRecognizer*)r;
    if ([key isEqualToString:@"minimumNumberOfTouches"]) return @(pan.minimumNumberOfTouches);
    if ([key isEqualToString:@"maximumNumberOfTouches"]) return @(pan.maximumNumberOfTouches);
    if ([key isEqualToString:@"allowedScrollTypesMask"]) {
      return NamesInGestureScrollTypeMask(pan.allowedScrollTypesMask);
    }
  }
  if ([r isKindOfClass:UIScreenEdgePanGestureRecognizer.class]) {
    if ([key isEqualToString:@"edges"]) {
      return NamesInGestureRectEdge(((UIScreenEdgePanGestureRecognizer*)r).edges);
    }
  }
  if ([r isKindOfClass:UIPinchGestureRecognizer.class]) {
    UIPinchGestureRecognizer* pinch = (UIPinchGestureRecognizer*)r;
    if ([key isEqualToString:@"scale"]) return @(pinch.scale);
    if ([key isEqualToString:@"velocity"]) return @(pinch.velocity);
  }
  if ([r isKindOfClass:UIRotationGestureRecognizer.class]) {
    UIRotationGestureRecognizer* turn = (UIRotationGestureRecognizer*)r;
    if ([key isEqualToString:@"rotation"]) return @(turn.rotation);
    if ([key isEqualToString:@"velocity"]) return @(turn.velocity);
  }
  if ([r isKindOfClass:UISwipeGestureRecognizer.class]) {
    UISwipeGestureRecognizer* swipe = (UISwipeGestureRecognizer*)r;
    if ([key isEqualToString:@"numberOfTouchesRequired"]) {
      return @(swipe.numberOfTouchesRequired);
    }
    if ([key isEqualToString:@"direction"]) {
      return NamesInGestureSwipeDirection(swipe.direction);
    }
  }
  return nil;
}

// Range checks. The type has already been checked by Require*; this only handles "must not be
// negative", which is a range problem, not a type problem, so it gets its own error message.
// Note that these two functions return true when **the value is usable**, so the NACRE_NUM family
// of macros cannot be used inside them (on failure the macros make the enclosing function return
// "true", which means the opposite here)
static bool CountValue(NSString* key, id value, NSUInteger* out, std::string* error) {
  if (!RequireInteger(value, key, error)) return false;
  double d = SafeNumber(value);
  if (d < 0) {
    *error = [NSString stringWithFormat:@"%@ must be a non-negative integer", key].UTF8String;
    return false;
  }
  *out = (NSUInteger)d;
  return true;
}

static bool AmountValue(NSString* key, id value, double* out, std::string* error) {
  if (!RequireNumber(value, key, error)) return false;
  double d = SafeNumber(value);
  if (d < 0) {
    *error = [NSString stringWithFormat:@"%@ must be a non-negative number", key].UTF8String;
    return false;
  }
  *out = d;
  return true;
}

// Bitmask values: string array -> number. "Not an array" and "unknown name" are two different
// errors, reported separately; the latter lists all valid names. Returns true when the value is
// usable
template <class Mask>
static bool MaskValue(BOOL (*fromNames)(id, Mask*, id*), NSString* choices, NSString* key,
                      id value, Mask* out, std::string* error) {
  id bad = nil;
  if (fromNames(value, out, &bad)) return true;
  *error = bad != nil
               ? EnumError(key, bad, choices)
               : [NSString stringWithFormat:@"%@ needs an array of names; expected any of: %@",
                                            key, choices].UTF8String;
  return false;
}

static BOOL WriteGestureProperty(id object, NSString* key, id value, std::string* error) {
  if (![object isKindOfClass:UIGestureRecognizer.class]) return NO;
  UIGestureRecognizer* r = (UIGestureRecognizer*)object;
  if ([key isEqualToString:@"isEnabled"]) { r.enabled = NACRE_BOOL(value, key); return YES; }
  if ([key isEqualToString:@"cancelsTouchesInView"]) {
    r.cancelsTouchesInView = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"delaysTouchesBegan"]) {
    r.delaysTouchesBegan = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"delaysTouchesEnded"]) {
    r.delaysTouchesEnded = NACRE_BOOL(value, key);
    return YES;
  }

  if ([r isKindOfClass:UITapGestureRecognizer.class]) {
    UITapGestureRecognizer* tap = (UITapGestureRecognizer*)r;
    NSUInteger n = 0;
    if ([key isEqualToString:@"numberOfTapsRequired"]) {
      if (CountValue(key, value, &n, error)) tap.numberOfTapsRequired = n;
      return YES;
    }
    if ([key isEqualToString:@"numberOfTouchesRequired"]) {
      if (CountValue(key, value, &n, error)) tap.numberOfTouchesRequired = n;
      return YES;
    }
  }
  if ([r isKindOfClass:UILongPressGestureRecognizer.class]) {
    UILongPressGestureRecognizer* press = (UILongPressGestureRecognizer*)r;
    NSUInteger n = 0;
    double amount = 0;
    if ([key isEqualToString:@"minimumPressDuration"]) {
      if (AmountValue(key, value, &amount, error)) press.minimumPressDuration = amount;
      return YES;
    }
    if ([key isEqualToString:@"allowableMovement"]) {
      if (AmountValue(key, value, &amount, error)) press.allowableMovement = amount;
      return YES;
    }
    if ([key isEqualToString:@"numberOfTapsRequired"]) {
      if (CountValue(key, value, &n, error)) press.numberOfTapsRequired = n;
      return YES;
    }
    if ([key isEqualToString:@"numberOfTouchesRequired"]) {
      if (CountValue(key, value, &n, error)) press.numberOfTouchesRequired = n;
      return YES;
    }
  }
  if ([r isKindOfClass:UIPanGestureRecognizer.class]) {
    UIPanGestureRecognizer* pan = (UIPanGestureRecognizer*)r;
    NSUInteger n = 0;
    // Measured: UIKit does not check whether the minimum exceeds the maximum (minimum 3, maximum 2
    // is accepted), and neither do we
    if ([key isEqualToString:@"minimumNumberOfTouches"]) {
      if (CountValue(key, value, &n, error)) pan.minimumNumberOfTouches = n;
      return YES;
    }
    if ([key isEqualToString:@"maximumNumberOfTouches"]) {
      if (CountValue(key, value, &n, error)) pan.maximumNumberOfTouches = n;
      return YES;
    }
    if ([key isEqualToString:@"allowedScrollTypesMask"]) {
      UIScrollTypeMask mask;
      if (MaskValue(GestureScrollTypeMaskFromNames, NamesForGestureScrollTypeMask(), key,
                    value, &mask, error)) {
        pan.allowedScrollTypesMask = mask;
      }
      return YES;
    }
  }
  if ([r isKindOfClass:UIScreenEdgePanGestureRecognizer.class]) {
    if ([key isEqualToString:@"edges"]) {
      UIRectEdge mask;
      if (MaskValue(GestureRectEdgeFromNames, NamesForGestureRectEdge(), key, value, &mask,
                    error)) {
        ((UIScreenEdgePanGestureRecognizer*)r).edges = mask;
      }
      return YES;
    }
  }
  // scale and rotation have no range check: measured, UIKit accepts 0 and negative values and reads
  // them back unchanged
  if ([r isKindOfClass:UIPinchGestureRecognizer.class]) {
    if ([key isEqualToString:@"scale"]) {
      ((UIPinchGestureRecognizer*)r).scale = NACRE_NUM(value, key);
      return YES;
    }
  }
  if ([r isKindOfClass:UIRotationGestureRecognizer.class]) {
    if ([key isEqualToString:@"rotation"]) {
      ((UIRotationGestureRecognizer*)r).rotation = NACRE_NUM(value, key);
      return YES;
    }
  }
  if ([r isKindOfClass:UISwipeGestureRecognizer.class]) {
    UISwipeGestureRecognizer* swipe = (UISwipeGestureRecognizer*)r;
    NSUInteger n = 0;
    if ([key isEqualToString:@"numberOfTouchesRequired"]) {
      if (CountValue(key, value, &n, error)) swipe.numberOfTouchesRequired = n;
      return YES;
    }
    // Measured: UIKit accepts an empty direction (value 0), so an empty array is not rejected
    if ([key isEqualToString:@"direction"]) {
      UISwipeGestureRecognizerDirection mask;
      if (MaskValue(GestureSwipeDirectionFromNames, NamesForGestureSwipeDirection(), key,
                    value, &mask, error)) {
        swipe.direction = mask;
      }
      return YES;
    }
  }
  return NO;
}

// The view the recognizer is attached to. A back edge, not ownership (the property is readonly in
// the header; the view side holds it strongly)
static nacre::NativeObjectRef ReadGestureObjectProperty(id object, const std::string& name) {
  if (![object isKindOfClass:UIGestureRecognizer.class]) return {};
  if (name == "view") {
    return {NacreKeep(((UIGestureRecognizer*)object).view), "UIView"};
  }
  return {};
}

static void ReadGestureObjectArray(id object, const std::string& name,
                                   std::vector<nacre::NativeObjectRef>& refs) {
  if ([object isKindOfClass:UIGestureRecognizer.class] && name == "recognizesSimultaneouslyWith") {
    NacreGestureDelegate* mine = objc_getAssociatedObject(object, kNacreGestureDelegateKey);
    for (UIGestureRecognizer* r in mine.simultaneous.allObjects) {
      refs.push_back({NacreKeep(r), GestureClassName(r)});
    }
    return;
  }
  if ([object isKindOfClass:UIView.class] && name == "gestureRecognizers") {
    for (UIGestureRecognizer* r in ((UIView*)object).gestureRecognizers) {
      refs.push_back({NacreKeep(r), GestureClassName(r)});
    }
  }
}

// Writing recognizesSimultaneouslyWith. Every item must be a recognizer; an empty array removes the
// feature
static bool WriteGestureObjectArray(id object, const std::string& name,
                                    const std::vector<void*>& values, std::string* error) {
  if (![object isKindOfClass:UIGestureRecognizer.class] || name != "recognizesSimultaneouslyWith") {
    return false;
  }
  UIGestureRecognizer* recognizer = (UIGestureRecognizer*)object;
  for (void* p : values) {
    if (![(__bridge id)p isKindOfClass:UIGestureRecognizer.class]) {
      *error = "recognizesSimultaneouslyWith needs an array of UIGestureRecognizer";
      return true;
    }
  }
  NacreGestureDelegate* mine = objc_getAssociatedObject(recognizer, kNacreGestureDelegateKey);
  if (values.empty() && mine == nil) return true;
  if (mine == nil || recognizer.delegate != mine) {
    mine = GestureDelegateFor(recognizer, @"recognizesSimultaneouslyWith", error);
    if (mine == nil) return true;
  }
  [mine.simultaneous removeAllObjects];
  for (void* p : values) [mine.simultaneous addObject:(__bridge UIGestureRecognizer*)p];
  GestureDelegateTrim(recognizer);
  return true;
}

// ---- Methods ----
// Argument taking with an error outlet: if it is not a recognizer, fill in a message rather than
// swallowing it as nil
static UIGestureRecognizer* gestureArg(const NacreArgs& args, size_t i, NSString* sel,
                                       std::string* error) {
  id given = args.object(i);
  if ([given isKindOfClass:UIGestureRecognizer.class]) return (UIGestureRecognizer*)given;
  *error = [NSString stringWithFormat:@"%@ needs a UIGestureRecognizer",
                                      [sel stringByReplacingOccurrencesOfString:@":"
                                                                     withString:@""]]
               .UTF8String;
  return nil;
}

// A view argument that may be null (the translationInView: group, where nil means the window's
// coordinate space).
// Following Web IDL: null and undefined are nil; anything else (a number, a string, a native object
// that is not a view) fills in an error rather than being swallowed as nil. Returns false when the
// argument is unusable
static bool optionalViewArg(const NacreArgs& args, size_t i, NSString* sel, UIView** out,
                            std::string* error) {
  id given = args.object(i);
  id raw = args.value(i);
  if ([given isKindOfClass:UIView.class]) {
    *out = (UIView*)given;
    return true;
  }
  if (given == nil && (raw == nil || raw == NSNull.null)) {
    *out = nil;
    return true;
  }
  NSString* head = [sel componentsSeparatedByString:@":"].firstObject ?: sel;
  ObjectTypeError(head.UTF8String, "UIView", true, error);
  return false;
}

// On the view: attach and detach
static bool GestureCallViewMethod(UIView* view, NSString* sel, const NacreArgs& args,
                                  std::string* out, std::string* error) {
  if ([sel isEqualToString:@"addGestureRecognizer:"]) {
    if (UIGestureRecognizer* r = gestureArg(args, 0, sel, error)) {
      [view addGestureRecognizer:r];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"removeGestureRecognizer:"]) {
    if (UIGestureRecognizer* r = gestureArg(args, 0, sel, error)) {
      [view removeGestureRecognizer:r];
    }
    *out = "null";
    return true;
  }
  return false;
}

// The recognizer's own
static bool GestureCallRecognizerMethod(UIGestureRecognizer* recognizer, NSString* sel,
                                        const NacreArgs& args, std::string* out,
                                        std::string* error) {
  // nacre:ownership-exempt requireGestureRecognizerToFail: -- measured, neither side holds the
  // other: releasing either one after setting up the relation frees it immediately
  if ([sel isEqualToString:@"requireGestureRecognizerToFail:"]) {
    if (UIGestureRecognizer* other = gestureArg(args, 0, sel, error)) {
      [recognizer requireGestureRecognizerToFail:other];
    }
    *out = "null";
    return true;
  }

  if (![recognizer isKindOfClass:UIPanGestureRecognizer.class]) return false;
  UIPanGestureRecognizer* pan = (UIPanGestureRecognizer*)recognizer;
  // nacre:ownership-exempt translationInView: -- only uses the view's coordinate space for
  // conversion, not held
  if ([sel isEqualToString:@"translationInView:"]) {
    UIView* view = nil;
    // Even when the argument is unusable, return a valid placeholder: the engine throws when it
    // sees error and never uses it
    *out = "null";
    if (optionalViewArg(args, 0, sel, &view, error)) {
      *out = EncodeJSON(PointToJSON([pan translationInView:view]));
    }
    return true;
  }
  // nacre:ownership-exempt velocityInView: -- only uses the view's coordinate space for conversion,
  // not held
  if ([sel isEqualToString:@"velocityInView:"]) {
    UIView* view = nil;
    // Even when the argument is unusable, return a valid placeholder: the engine throws when it
    // sees error and never uses it
    *out = "null";
    if (optionalViewArg(args, 0, sel, &view, error)) {
      *out = EncodeJSON(PointToJSON([pan velocityInView:view]));
    }
    return true;
  }
  // nacre:ownership-exempt setTranslation:inView: -- only uses the view's coordinate space for
  // conversion, not held
  if ([sel isEqualToString:@"setTranslation:inView:"]) {
    UIView* view = nil;
    if (optionalViewArg(args, 1, sel, &view, error)) {
      [pan setTranslation:JSONToPoint(args.value(0)) inView:view];
    }
    *out = "null";
    return true;
  }
  return false;
}

static bool GestureCallMethod(id object, NSString* sel, const NacreArgs& args,
                              std::string* out, std::string* error) {
  if ([object isKindOfClass:UIView.class]) {
    return GestureCallViewMethod((UIView*)object, sel, args, out, error);
  }
  if ([object isKindOfClass:UIGestureRecognizer.class]) {
    return GestureCallRecognizerMethod((UIGestureRecognizer*)object, sel, args, out, error);
  }
  return false;
}

}  // namespace nacre_bridge

// ---- Registration ----
// UIView is listed: gestureRecognizers, addGestureRecognizer: and removeGestureRecognizer: are
// UIView members, claimed by this domain
@interface NacreGestureDomain : NSObject
@end
@implementation NacreGestureDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "gesture";
  d.classes = {UIGestureRecognizer.class, UIView.class};
  d.read = nacre_bridge::ReadGestureProperty;
  d.write = nacre_bridge::WriteGestureProperty;
  d.readObject = nacre_bridge::ReadGestureObjectProperty;
  d.readObjectArray = nacre_bridge::ReadGestureObjectArray;
  d.writeObjectArray = nacre_bridge::WriteGestureObjectArray;
  d.call = nacre_bridge::GestureCallMethod;
  d.construct = nacre_bridge::GestureConstruct;
  d.subscribe = nacre_bridge::GestureSetSubscription;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
