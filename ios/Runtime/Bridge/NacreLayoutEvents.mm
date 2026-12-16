// Layout callbacks: layoutsubviews on UIView; beforelayout / layout on UIViewController.
//
// Native classes cannot be subclassed in JS, so UIKit's layout override points
// (UIView.layoutSubviews, UIViewController.viewWillLayoutSubviews,
// UIViewController.viewDidLayoutSubviews) are converted into synchronous events with
// ResizeObserver-style deduplication (bounds.size + safeAreaInsets per subscribed event).
//
// Like NacreAppearance.mm, method swizzling is lazy: nothing is exchanged until a listener for
// one of these events is attached. Once exchanged, unsubscribed views/pages cost only one
// associated-object lookup.

#import "NacreBridge.h"

#import <objc/runtime.h>

static const void* kNacreLayoutStateKey = &kNacreLayoutStateKey;

@interface NacreLayoutSnapshot : NSObject
@property(nonatomic) BOOL valid;
@property(nonatomic) CGSize size;
@property(nonatomic) UIEdgeInsets safeAreaInsets;
@end
@implementation NacreLayoutSnapshot
@end

@interface NacreLayoutObserverState : NSObject
@property(nonatomic, strong) NSMutableDictionary<NSString*, NacreLayoutSnapshot*>* snapshots;
@end
@implementation NacreLayoutObserverState
@end

static BOOL ShouldEmitLayoutFor(id target, NSString* type, UIView* view) {
  if (view == nil) return NO;
  NacreLayoutObserverState* state = objc_getAssociatedObject(target, kNacreLayoutStateKey);
  if (state == nil) return NO;
  NacreLayoutSnapshot* snap = state.snapshots[type];
  if (snap == nil) return NO;

  CGSize size = view.bounds.size;
  UIEdgeInsets insets = view.safeAreaInsets;
  if (snap.valid && CGSizeEqualToSize(snap.size, size) &&
      UIEdgeInsetsEqualToEdgeInsets(snap.safeAreaInsets, insets)) {
    return NO;
  }
  snap.valid = YES;
  snap.size = size;
  snap.safeAreaInsets = insets;
  return YES;
}

static void EmitViewLayoutIfChanged(UIView* view) {
  if (!ShouldEmitLayoutFor(view, @"layoutsubviews", view)) return;
  nacre_bridge::NacreEmitEventNow(view, "UIView", @"layoutsubviews", nil, nullptr);
}

static void EmitControllerLayoutIfChanged(UIViewController* vc, NSString* type) {
  UIView* view = vc.viewIfLoaded;
  if (!ShouldEmitLayoutFor(vc, type, view)) return;
  const char* className = "UIViewController";
  if ([vc isKindOfClass:UINavigationController.class]) {
    className = "UINavigationController";
  } else if ([vc isKindOfClass:UITabBarController.class]) {
    className = "UITabBarController";
  }
  nacre_bridge::NacreEmitEventNow(vc, className, type, nil, nullptr);
}

@interface UIView (NacreLayoutEvents)
@end

@implementation UIView (NacreLayoutEvents)
- (void)nacre_layoutSubviews {
  [self nacre_layoutSubviews];
  EmitViewLayoutIfChanged(self);
}
@end

@interface UIViewController (NacreLayoutEvents)
@end

@implementation UIViewController (NacreLayoutEvents)
- (void)nacre_viewWillLayoutSubviews {
  [self nacre_viewWillLayoutSubviews];
  EmitControllerLayoutIfChanged(self, @"beforelayout");
}

- (void)nacre_viewDidLayoutSubviews {
  [self nacre_viewDidLayoutSubviews];
  EmitControllerLayoutIfChanged(self, @"layout");
}
@end

namespace nacre_bridge {

static void ExchangeMethod(Class cls, SEL original, SEL replacement) {
  Method a = class_getInstanceMethod(cls, original);
  Method b = class_getInstanceMethod(cls, replacement);
  if (a != NULL && b != NULL) method_exchangeImplementations(a, b);
}

static void InstallViewLayoutHook(void) {
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    ExchangeMethod(UIView.class, @selector(layoutSubviews), @selector(nacre_layoutSubviews));
  });
}

static void InstallControllerLayoutHooks(void) {
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    ExchangeMethod(UIViewController.class, @selector(viewWillLayoutSubviews),
                   @selector(nacre_viewWillLayoutSubviews));
    ExchangeMethod(UIViewController.class, @selector(viewDidLayoutSubviews),
                   @selector(nacre_viewDidLayoutSubviews));
  });
}

static NacreSubscribed LayoutEventsSubscribe(id object, NSString* type, BOOL on,
                                             std::string* error) {
  (void)error;
  BOOL isViewEvent = [object isKindOfClass:UIView.class] &&
                     [type isEqualToString:@"layoutsubviews"];
  BOOL isControllerEvent = [object isKindOfClass:UIViewController.class] &&
                           ([type isEqualToString:@"beforelayout"] ||
                            [type isEqualToString:@"layout"]);
  if (!isViewEvent && !isControllerEvent) return false;

  NacreLayoutObserverState* state = objc_getAssociatedObject(object, kNacreLayoutStateKey);
  if (on) {
    if (isViewEvent) InstallViewLayoutHook();
    else InstallControllerLayoutHooks();
    if (state == nil) {
      state = [NacreLayoutObserverState new];
      state.snapshots = [NSMutableDictionary dictionary];
      objc_setAssociatedObject(object, kNacreLayoutStateKey, state,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    if (state.snapshots[type] == nil) {
      state.snapshots[type] = [NacreLayoutSnapshot new];
    }
  } else if (state != nil) {
    [state.snapshots removeObjectForKey:type];
    if (state.snapshots.count == 0) {
      objc_setAssociatedObject(object, kNacreLayoutStateKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
  }
  return true;
}

}  // namespace nacre_bridge

@interface NacreLayoutEventsDomain : NSObject
@end
@implementation NacreLayoutEventsDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "layout-events";
  d.classes = {UIView.class, UIViewController.class};
  d.subscribe = nacre_bridge::LayoutEventsSubscribe;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
