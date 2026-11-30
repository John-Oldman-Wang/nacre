// Event trampolines: system callbacks (target-action, delegate methods, notifications) arrive at
// these small objects first, and they do just one thing: pass them on to NacreRuntime to dispatch
// as JS events.
//
// Each keeps only a weak reference back to the runtime and holds no JS function. The code that
// creates them and attaches them to native objects is in the subscription section of
// NacreRuntime.mm.
#import "NacreRuntimeInternal.h"

#import <objc/runtime.h>

#include "Bridge/NacreBridge.h"

using namespace nacre_bridge;

// Trampoline for control events.
//
// The control holds it through an associated object (`addTarget:action:` itself does **not** retain
// the target; the header says "the target is not retained"). It records only an event name and a
// weak reference back to the runtime, and **holds no JS function**. On dispatch it looks up the
// wrapper from the native pointer and goes through the wrapper's own dispatchEvent. So the only
// lifetime question left for callbacks is "is the wrapper alive", which the ownership mirror
// already solves.

@implementation NacreControlTarget
// The two-argument action. **The one-argument version doesn't get the UIEvent**, and the touch
// location can only be taken from it, and only at this moment: the event is dispatched one turn
// later, when the UIEvent is long gone.
- (void)fire:(UIControl*)sender forEvent:(UIEvent*)event {
  [self.runtime emitControlEvent:self.type from:sender event:event];
}
// UIBarButtonItem isn't a UIControl, but target/action works the same way, so this trampoline is
// reused; only the sender's class name differs
- (void)fireBarButton:(UIBarButtonItem*)sender {
  [self.runtime emitEvent:self.type from:sender className:"UIBarButtonItem" then:nil];
}
@end

// Change notifications for local storage. Like the two above, it holds only the handle, not JS
// functions.
//
// A notification is used instead of per-key KVO because a single process without App Groups or
// iCloud is fully covered by the notification, while per-key subscription would first need the TODO
// "route subscriptions by event name" solved.
// A boundary to know (in the header's words): this notification **only fires for changes made in
// this process**; changes from other processes and iCloud aren't received. The exact opposite of
// the Web's storage event, which only fires when **another tab** makes the change and not for your
// own.

@implementation NacreDefaultsObserver
- (void)defaultsChanged:(NSNotification*)note {
  NSUserDefaults* d = self.defaults;
  if (d == nil) return;
  [self.runtime emitEvent:@"change" from:d className:"NSUserDefaults" then:nil];
}
@end

// Scroll trampoline. Like the control one it **holds only the handle, not JS functions**. The
// difference is that all of UIScrollView's events are on the delegate, and the delegate is one
// object, not a set of actions that can be registered separately. So subscription state is tracked
// here: types not in types never cross the bridge at all. This is the first place lazy subscription
// really saves cost rather than just being tidy.

@implementation NacreScrollDelegate

- (void)emit:(NSString*)type from:(UIScrollView*)sv {
  if (![self.types containsObject:type]) return;
  [self.runtime emitEvent:type from:sv className:"UIScrollView" then:nil];
}

- (void)scrollViewDidScroll:(UIScrollView*)scrollView {
  if (![self.types containsObject:@"scroll"]) return;
  if (self.scrollPending) return;
  self.scrollPending = YES;
  __weak NacreScrollDelegate* weakSelf = self;
  [self.runtime emitEvent:@"scroll"
                     from:scrollView
                className:"UIScrollView"
                     then:^{ weakSelf.scrollPending = NO; }];
}

- (void)scrollViewWillBeginDragging:(UIScrollView*)scrollView {
  [self emit:@"dragbegin" from:scrollView];
}
// The moment the finger lifts, the system asks on the spot "where to stop", with the velocity at
// release (pt/ms) and the stopping point it computed. beforedragend is dispatched synchronously,
// and targetContentOffset on the event is writable: wherever a listener sets it is where scrolling
// stops. If nobody listens, the listener doesn't change it, or changes it to something that isn't a
// point, the system's value is used
- (void)scrollViewWillEndDragging:(UIScrollView*)scrollView
                     withVelocity:(CGPoint)velocity
              targetContentOffset:(inout CGPoint*)targetContentOffset {
  if (![self.types containsObject:@"beforedragend"]) return;
  NSDictionary* payload = @{
    @"velocity": @{@"x": @(velocity.x), @"y": @(velocity.y)},
    @"targetContentOffset": @{@"x": @(targetContentOffset->x), @"y": @(targetContentOffset->y)},
  };
  NSData* data = [NSJSONSerialization dataWithJSONObject:payload options:0 error:nil];
  NSString* json = data != nil ? [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding] : nil;
  NSString* answer = nacre_bridge::NacreEmitEventForAnswer(scrollView, "UIScrollView",
                                                           @"beforedragend", json,
                                                           @"targetContentOffset",
                                                           "UIScrollViewDragEndEvent");
  if (answer == nil) return;
  id point = [NSJSONSerialization JSONObjectWithData:[answer dataUsingEncoding:NSUTF8StringEncoding]
                                             options:0 error:nil];
  if (![point isKindOfClass:NSDictionary.class]) return;
  id x = point[@"x"];
  id y = point[@"y"];
  if (![x isKindOfClass:NSNumber.class] || ![y isKindOfClass:NSNumber.class]) return;
  const double px = [x doubleValue];
  const double py = [y doubleValue];
  if (!isfinite(px) || !isfinite(py)) return;
  *targetContentOffset = CGPointMake(px, py);
}

// The willDecelerate argument isn't put on the event: one turn later, JS reading isDecelerating
// gets the fact, while the argument is only a prediction
- (void)scrollViewDidEndDragging:(UIScrollView*)scrollView
                  willDecelerate:(BOOL)decelerate {
  [self emit:@"dragend" from:scrollView];
}
- (void)scrollViewWillBeginDecelerating:(UIScrollView*)scrollView {
  [self emit:@"deceleratebegin" from:scrollView];
}
- (void)scrollViewDidEndDecelerating:(UIScrollView*)scrollView {
  [self emit:@"decelerateend" from:scrollView];
}
- (void)scrollViewDidEndScrollingAnimation:(UIScrollView*)scrollView {
  [self emit:@"scrollanimationend" from:scrollView];
}
- (void)scrollViewDidScrollToTop:(UIScrollView*)scrollView {
  [self emit:@"scrolltotop" from:scrollView];
}
- (void)scrollViewDidChangeAdjustedContentInset:(UIScrollView*)scrollView {
  [self emit:@"adjustedcontentinsetchange" from:scrollView];
}

@end

// Animation trampoline. Like the others it holds only the handle, not JS functions, but with an
// extra complication found nowhere else: **addAnimation: copies the animation**, and the delegate
// is copied along with it, so the anim in the callback is that copy and its pointer doesn't match
// the object JS created. So the trampoline remembers the original object and dispatches to it,
// which is what JS listens to anyway.
//
// origin is weak: the animation holds the delegate strongly, and holding back strongly would make a
// cycle. As long as JS holds the wrapper the original object stays alive; once the wrapper is gone
// nobody is listening anyway.

@implementation NacreAnimationDelegate

// Check types before origin; the order can't be swapped (see the comment above)
- (void)animationDidStart:(CAAnimation*)anim {
  if (![self.types containsObject:@"start"]) return;
  CAAnimation* origin = self.origin;
  if (origin == nil) return;
  [self.runtime emitEvent:@"start"
                     from:origin
                className:AnimationClassName(origin)
                     then:nil];
}

// finished **can't be read** from the animation object, so it has to travel on the event
- (void)animationDidStop:(CAAnimation*)anim finished:(BOOL)flag {
  if (![self.types containsObject:@"stop"]) return;
  CAAnimation* origin = self.origin;
  if (origin == nil) return;
  [self.runtime emitEvent:@"stop"
                     from:origin
                className:AnimationClassName(origin)
                     json:flag ? "true" : "false"
               eventClass:"CAAnimationEvent"];
}

@end

// CADisplayLink trampoline (the class is declared in NacreBridge.h because the object-creating
// factory also needs it). It runs once per frame, so it is kept as short as possible: without a
// subscription it returns at once, without even entering emit.
//
// The event **carries three times**, because by the next turn the properties read from the link
// already hold the next frame's values; the test for whether an event carries data is "can that
// information be read back later".
@implementation NacreDisplayLinkTarget
- (void)tick:(CADisplayLink*)sender {
  if (!self.subscribed) return;
  NacreRuntime* runtime = self.runtime;
  CADisplayLink* link = self.link;
  if (runtime == nil || link == nil) return;
  // Seconds, as in ObjC. The lower layer follows native; the upper layer's rAF may switch to
  // milliseconds later
  NSString* json =
      [NSString stringWithFormat:@"{\"timestamp\":%.9f,\"duration\":%.9f,"
                                 @"\"targetTimestamp\":%.9f}",
                                 sender.timestamp, sender.duration,
                                 sender.targetTimestamp];
  [runtime emitEvent:@"tick"
                from:link
           className:"CADisplayLink"
                json:json.UTF8String
          eventClass:"CADisplayLinkEvent"];
}
@end

// Navigation trampoline. The same structure as the scroll one, except these two events **carry a
// viewController**: "which page" can't be read from the nav at the moment of willShow
// (topViewController hasn't switched yet), so whatever native delivers is carried; the test for
// whether an event carries data is "can that information be read from the object", not "never carry
// anything".

@implementation NacreNavDelegate

- (void)emit:(NSString*)type from:(UINavigationController*)nav with:(UIViewController*)vc {
  if (![self.types containsObject:type]) return;
  [self.runtime emitEvent:type
                     from:nav
                className:"UINavigationController"
                     with:vc
             payloadClass:"UIViewController"
               eventClass:"UINavigationControllerEvent"];
}

- (void)navigationController:(UINavigationController*)navigationController
      willShowViewController:(UIViewController*)viewController
                    animated:(BOOL)animated {
  [self emit:@"beforeshow" from:navigationController with:viewController];
  // For the runtime itself: report @stack again when this transition ends (completed or cancelled).
  // In the middle of a transition, the JS side only adds and never removes when rebuilding the
  // "navigation stack" edge (the popped page is still moving on screen, and a swipe back may still
  // be cancelled, putting it back on the stack); only at the end are the pages that really left
  // released per the stack. Pushes and pops without animation have no transition, so didShow alone
  // is enough
  id<UIViewControllerTransitionCoordinator> coordinator =
      navigationController.transitionCoordinator;
  if (coordinator != nil && [self.types containsObject:@"@stack"]) {
    __weak NacreNavDelegate* weakSelf = self;
    __weak UINavigationController* weakNav = navigationController;
    [coordinator animateAlongsideTransition:nil
                                 completion:^(id<UIViewControllerTransitionCoordinatorContext> context) {
                                   [weakSelf emitStack:weakNav];
                                 }];
  }
}

- (void)navigationController:(UINavigationController*)navigationController
       didShowViewController:(UIViewController*)viewController
                    animated:(BOOL)animated {
  [self emit:@"show" from:navigationController with:viewController];
  // For the runtime itself: the stack may have changed (the user tapped back or swiped back). The
  // JS side uses it to rebuild the "which pages the navigation controller holds" edge. No payload;
  // JS reads the stack itself
  [self emitStack:navigationController];
}

- (void)emitStack:(UINavigationController*)nav {
  if (nav == nil || ![self.types containsObject:@"@stack"]) return;
  [self.runtime emitEvent:@"@stack" from:nav className:"UINavigationController" then:nil];
}

@end

// Tab controller trampoline. It forwards only one thing: the user tapped a tab.
// The delegate method for "may it switch there" must return a BOOL synchronously, and isn't wired
// up.

@implementation NacreTabDelegate

- (void)tabBarController:(UITabBarController*)tabBarController
    didSelectViewController:(UIViewController*)viewController {
  if (![self.types containsObject:@"tabselect"]) return;
  const char* payloadClass =
      [viewController isKindOfClass:UINavigationController.class] ? "UINavigationController"
      : [viewController isKindOfClass:UITabBarController.class]   ? "UITabBarController"
                                                                  : "UIViewController";
  [self.runtime emitEvent:@"tabselect"
                     from:tabBarController
                className:"UITabBarController"
                     with:viewController
             payloadClass:payloadClass
               eventClass:"UITabBarControllerEvent"];
}

@end

// Trampoline for modal pages being dismissed. The delegate is attached to the
// presentationController, but events are dispatched to **the presented VC**:
// UIPresentationController is of no other use to JS, and is exposed only to attach a delegate.
//
// The tricky part: the presentationController only exists once presentation starts, so a JS
// subscription made before present can't be installed. The fix is to record the subscription state
// on the VC and install it again at present time.

@implementation NacrePresentationDelegate

- (void)emit:(NSString*)type from:(UIPresentationController*)pc {
  if (![self.types containsObject:type]) return;
  [self.runtime emitEvent:type
                     from:pc.presentedViewController
                className:"UIViewController"
                     then:nil];
}

- (void)presentationControllerWillDismiss:(UIPresentationController*)pc {
  [self emit:@"beforedismiss" from:pc];
}
- (void)presentationControllerDidDismiss:(UIPresentationController*)pc {
  [self emit:@"dismiss" from:pc];
  // For the runtime itself: the user swiped this page away. The JS side uses it to release the "the
  // presenting page holds it" edge
  [self emit:@"@dismissed" from:pc];
}
// The user tried to dismiss but was blocked (isModalInPresentation is on)
- (void)presentationControllerDidAttemptToDismiss:(UIPresentationController*)pc {
  [self emit:@"dismissattempt" from:pc];
}

@end

// Associated object key: event name -> NacreControlTarget
const void* kNacreControlTargetsKey = &kNacreControlTargetsKey;
// Associated object key: UIScrollView -> NacreScrollDelegate.
// scrollView.delegate is weak, so the trampoline must be held by the associated object
const void* kNacreScrollDelegateKey = &kNacreScrollDelegateKey;
// Observer for local storage change notifications
const void* kNacreDefaultsObserverKey = &kNacreDefaultsObserverKey;
// Likewise: navigationController.delegate is also weak
const void* kNacreNavDelegateKey = &kNacreNavDelegateKey;
// Associated object key: UITabBarController -> NacreTabDelegate (the delegate property is weak)
const void* kNacreTabDelegateKey = &kNacreTabDelegateKey;
// Associated object key: CAAnimation -> NacreAnimationDelegate.
// anim.delegate is **strong** (the opposite of the others), so this associated object exists only
// to find it again when unsubscribing, not to hold it
const void* kNacreAnimationDelegateKey = &kNacreAnimationDelegateKey;
// Associated object key: UIViewController -> NacrePresentationDelegate.
// Recorded on the VC rather than the presentationController, because the latter only exists once
// presentation happens
const void* kNacrePresentationDelegateKey = &kNacrePresentationDelegateKey;
