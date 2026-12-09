// Pinch zoom on scroll views: which subview zooms (viewForZooming) and the three zoom events
// (zoombegin, zoom, zoomend).
//
// Before it zooms, UIKit asks the scroll view's delegate on the spot which subview to zoom
// (viewForZoomingInScrollView:). The question carries nothing but the scroll view itself, so the
// answer doesn't depend on the call: JS sets it beforehand as the viewForZooming property, and the
// delegate part here answers from it without entering JS. UIKit asks often: 8 times for one
// non-animated setZoomScale:, 11 to 15 times for an animated one, never for writing contentOffset
// or for layout (measured on a device).
//
// The zoom view is held weakly. It is normally a subview of the scroll view and the view tree holds
// it; holding it strongly here would make a cycle when JS hands in an ancestor of the scroll view.
// On the JS side it is a back edge (nativeSetObject), like superview.
//
// The three notifications are dispatched one turn later and carry no data: the view is read from
// viewForZooming, the scale from zoomScale (at scrollViewDidEndZooming: the atScale argument equals
// zoomScale, measured). zoom is coalesced like scroll: while one is waiting in the queue, another
// is not queued.
//
// The delegate slot is shared (scroll events in the core, the list's events in its domain), so the
// part goes in with NacreAddDelegatePart. It is there while there is a zoom view or a zoom event
// listener, and leaves when neither remains. Its methods don't overlap with the other parts'.

#import "NacreBridge.h"

#import <objc/runtime.h>

static const void* kNacreScrollZoomKey = &kNacreScrollZoomKey;

@interface NacreScrollZoomDelegate : NSObject <UIScrollViewDelegate>
@property(nonatomic, weak) UIView* zoomView;
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
// Coalescing zoom: set while one is waiting in the queue
@property(nonatomic, assign) BOOL zoomPending;
@end

@implementation NacreScrollZoomDelegate

- (UIView*)viewForZoomingInScrollView:(UIScrollView*)scrollView {
  return self.zoomView;
}

- (void)scrollViewWillBeginZooming:(UIScrollView*)scrollView withView:(UIView*)view {
  if (![self.types containsObject:@"zoombegin"]) return;
  nacre_bridge::NacreEmitEvent(scrollView, "UIScrollView", @"zoombegin");
}

- (void)scrollViewDidZoom:(UIScrollView*)scrollView {
  if (![self.types containsObject:@"zoom"]) return;
  if (self.zoomPending) return;
  self.zoomPending = YES;
  nacre_bridge::NacreEmitEvent(scrollView, "UIScrollView", @"zoom");
  // Events are queued on the main queue; this block is queued right behind the one above, so the
  // flag clears just after the event has been dispatched
  __weak NacreScrollZoomDelegate* weakSelf = self;
  dispatch_async(dispatch_get_main_queue(), ^{ weakSelf.zoomPending = NO; });
}

- (void)scrollViewDidEndZooming:(UIScrollView*)scrollView
                       withView:(UIView*)view
                        atScale:(CGFloat)scale {
  if (![self.types containsObject:@"zoomend"]) return;
  nacre_bridge::NacreEmitEvent(scrollView, "UIScrollView", @"zoomend");
}

@end

namespace nacre_bridge {

static NSArray<NSString*>* ZoomEventNames(void) {
  static NSArray<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ names = @[ @"zoombegin", @"zoom", @"zoomend" ]; });
  return names;
}

static NacreScrollZoomDelegate* ZoomPart(UIScrollView* sv) {
  return objc_getAssociatedObject(sv, kNacreScrollZoomKey);
}

static NacreScrollZoomDelegate* AddZoomPart(UIScrollView* sv) {
  NacreScrollZoomDelegate* part = ZoomPart(sv);
  if (part != nil) return part;
  part = [NacreScrollZoomDelegate new];
  part.types = [NSMutableSet set];
  objc_setAssociatedObject(sv, kNacreScrollZoomKey, part, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  NacreAddDelegatePart(sv, part);
  return part;
}

// With no zoom view and no listener left, leave the slot: the scroll view goes back to not zooming
// and nothing of ours is asked
static void DropZoomPartIfUnused(UIScrollView* sv) {
  NacreScrollZoomDelegate* part = ZoomPart(sv);
  if (part == nil || part.zoomView != nil || part.types.count > 0) return;
  NacreRemoveDelegatePart(sv, part);
  objc_setAssociatedObject(sv, kNacreScrollZoomKey, nil, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
}

static nacre::NativeObjectRef ReadScrollZoomObjectProperty(id object, const std::string& name) {
  if (![object isKindOfClass:UIScrollView.class]) return {};
  if (name == "viewForZooming") {
    return {NacreKeep(ZoomPart((UIScrollView*)object).zoomView), "UIView"};
  }
  return {};
}

static bool WriteScrollZoomObjectProperty(id object, const std::string& name, id value,
                                          std::string* error) {
  if (![object isKindOfClass:UIScrollView.class]) return false;
  if (name == "viewForZooming") {
    if (value != nil && ![value isKindOfClass:UIView.class]) {
      ObjectTypeError(name, "UIView", true, error);
      return true;
    }
    UIScrollView* sv = (UIScrollView*)object;
    if (value != nil) {
      AddZoomPart(sv).zoomView = (UIView*)value;
    } else {
      ZoomPart(sv).zoomView = nil;
      DropZoomPartIfUnused(sv);
    }
    return true;
  }
  return false;
}

// Only the three zoom names are claimed. Others fall through to the core scroll branch, which also
// reports names neither side knows
static NacreSubscribed ScrollZoomSetSubscription(id object, NSString* type, BOOL on,
                                                 std::string* error) {
  if (![object isKindOfClass:UIScrollView.class]) return false;
  if (![ZoomEventNames() containsObject:type]) return false;
  UIScrollView* sv = (UIScrollView*)object;
  if (on) {
    [AddZoomPart(sv).types addObject:type];
  } else {
    [ZoomPart(sv).types removeObject:type];
    DropZoomPartIfUnused(sv);
  }
  return true;
}

}  // namespace nacre_bridge

@interface NacreScrollZoomDomain : NSObject
@end
@implementation NacreScrollZoomDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "scroll-zoom";
  d.classes = {UIScrollView.class};
  d.readObject = nacre_bridge::ReadScrollZoomObjectProperty;
  d.writeObject = nacre_bridge::WriteScrollZoomObjectProperty;
  d.subscribe = nacre_bridge::ScrollZoomSetSubscription;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
