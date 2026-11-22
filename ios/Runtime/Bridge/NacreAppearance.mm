// Page appearance and disappearance: the four events beforeappear / appear / beforedisappear /
// disappear.
//
// UIKit has no notification or delegate for these four moments, only override points (the
// viewWillAppear: group). Native classes can't be subclassed in JS, so the runtime turns the
// override points into events.
//
// The approach is to replace these four methods on the UIViewController **base class**: call the
// original implementation first, then check whether anyone subscribed to this event on this page,
// and dispatch if so. Chosen over "the runtime compiling a few page subclasses of its own" for
// three reasons:
//   - It works for every kind of page (navigation controllers, tab bar controllers, the host's own
//     pages in the future), without a subclass per kind or changes to the places in the core that
//     create pages
//   - Apple requires subclasses overriding these methods to call super, so the base class
//     implementation is always reached
//   - The whole capability lives in this one file
//
// The replacement is lazy: it happens only when someone first subscribes to one of these four
// events. Unused, nothing is replaced, and the pages in the process are exactly as without this
// file. Once replaced, each appearance of a page without subscriptions costs one more associated
// object lookup, without crossing the bridge.
//
// Like other native notifications, events are dispatched on the next turn and can't be canceled.
// They carry one field, animated: it is the method's argument and can't be read back later.

#import "NacreBridge.h"

#import <objc/runtime.h>

// page -> which events it subscribed to (NSMutableSet<NSString*>)
static const void* kNacreAppearanceTypesKey = &kNacreAppearanceTypesKey;

static void NacreAppearanceEmit(UIViewController* controller, NSString* type, BOOL animated) {
  NSSet<NSString*>* types = objc_getAssociatedObject(controller, kNacreAppearanceTypesKey);
  if (![types containsObject:type]) return;
  // Which JS class to use if the wrapper was collected and has to be recreated: the two recognizable
  // containers, everything else as a plain page
  const char* className = "UIViewController";
  if ([controller isKindOfClass:UINavigationController.class]) {
    className = "UINavigationController";
  } else if ([controller isKindOfClass:UITabBarController.class]) {
    className = "UITabBarController";
  }
  nacre_bridge::NacreEmitEventWithJSON(controller, className, type,
                                       animated ? @"{\"animated\":true}"
                                                : @"{\"animated\":false}",
                                       "UIViewControllerAppearanceEvent");
}

// The four replacement methods. After the swap, [self nacre_viewWillAppear:] calls the original
// implementation
@interface UIViewController (NacreAppearance)
@end

@implementation UIViewController (NacreAppearance)

- (void)nacre_viewWillAppear:(BOOL)animated {
  [self nacre_viewWillAppear:animated];
  NacreAppearanceEmit(self, @"beforeappear", animated);
}

- (void)nacre_viewDidAppear:(BOOL)animated {
  [self nacre_viewDidAppear:animated];
  NacreAppearanceEmit(self, @"appear", animated);
}

- (void)nacre_viewWillDisappear:(BOOL)animated {
  [self nacre_viewWillDisappear:animated];
  NacreAppearanceEmit(self, @"beforedisappear", animated);
}

- (void)nacre_viewDidDisappear:(BOOL)animated {
  [self nacre_viewDidDisappear:animated];
  NacreAppearanceEmit(self, @"disappear", animated);
}

@end

namespace nacre_bridge {

static NSArray<NSString*>* AppearanceEventNames(void) {
  return @[@"beforeappear", @"appear", @"beforedisappear", @"disappear"];
}

static void Exchange(SEL original, SEL replacement) {
  Method a = class_getInstanceMethod(UIViewController.class, original);
  Method b = class_getInstanceMethod(UIViewController.class, replacement);
  if (a != NULL && b != NULL) method_exchangeImplementations(a, b);
}

// All four methods are implemented by UIViewController itself (not inherited), so swap them
// directly
static void InstallAppearanceHooks(void) {
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    Exchange(@selector(viewWillAppear:), @selector(nacre_viewWillAppear:));
    Exchange(@selector(viewDidAppear:), @selector(nacre_viewDidAppear:));
    Exchange(@selector(viewWillDisappear:), @selector(nacre_viewWillDisappear:));
    Exchange(@selector(viewDidDisappear:), @selector(nacre_viewDidDisappear:));
  });
}

// Only these four names are recognized. Other names aren't claimed and fall through to the core's
// page branch (the three modal events, navigation and tab bar events), which also reports names
// nobody knows
static NacreSubscribed AppearanceSetSubscription(id object, NSString* type, BOOL on, std::string* error) {
  if (![object isKindOfClass:UIViewController.class]) return false;
  if (![AppearanceEventNames() containsObject:type]) return false;
  NSMutableSet<NSString*>* types = objc_getAssociatedObject(object, kNacreAppearanceTypesKey);
  if (on) {
    InstallAppearanceHooks();
    if (types == nil) {
      types = [NSMutableSet set];
      objc_setAssociatedObject(object, kNacreAppearanceTypesKey, types,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    [types addObject:type];
  } else if (types != nil) {
    [types removeObject:type];
    if (types.count == 0) {
      objc_setAssociatedObject(object, kNacreAppearanceTypesKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
  }
  return true;
}

}  // namespace nacre_bridge

@interface NacreAppearanceDomain : NSObject
@end
@implementation NacreAppearanceDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "appearance";
  d.classes = {UIViewController.class};
  d.subscribe = nacre_bridge::AppearanceSetSubscription;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
