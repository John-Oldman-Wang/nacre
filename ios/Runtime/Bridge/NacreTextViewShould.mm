// One domain: the "system asks on the spot" events of multi-line text input (UITextView). Same
// shape as the single-line text field's (NacreTextFieldDelegate.mm): preventDefault() in a listener
// means "no":
//
//   beforefocus  ← textViewShouldBeginEditing:     cancel = do not start editing
//   beforeblur   ← textViewShouldEndEditing:       cancel = do not end editing
//   beforeinput  ← textView:shouldChangeTextInRange:replacementText:
//                                                  cancel = this change does not happen
//   linkclick    ← textView:primaryActionForTextItem:defaultAction:
//                                                  a link in rich text was tapped.
//                                                  cancel = do not open
//
// All are dispatched synchronously (NacreEmitEventSync) and cancelable; the answer goes back to the
// system only after the listeners have run. No listener, or a listener that throws, means the
// system default.
//
// The delegate slot: UITextView's delegate is the same as UIScrollView's, and the core's scroll
// events and selectionchange (NacreTextView.mm) put things into it too. So this also adds a party
// with NacreAddDelegatePart instead of writing delegate directly. The party is present while any of
// the four names has a listener and removed when none does, in which case the system never asks.
//
// beforeinput: iOS 26 added a version that takes multiple ranges (...InRanges:). When no party in
// the slot implements it, the system calls this single-range one with the union of the ranges (as
// the header says), so only this one is implemented, the same as for text fields.
//
// linkclick only handles links. Attachments and custom tags in rich text (the other two kinds of
// UITextItem) follow the system default. The system's default action is to open the link (in Safari
// or the matching app).
#import "NacreBridge.h"

#import <objc/runtime.h>

@interface NacreTextViewShouldDelegate : NSObject <UITextViewDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreTextViewShouldDelegate

// Return the BOOL the system wants: YES unless a listener canceled
- (BOOL)ask:(NSString*)type view:(UITextView*)view json:(NSString*)json {
  if (![self.types containsObject:type]) return YES;
  // The two that carry fields each have their own class; beforefocus and beforeblur carry none and
  // are plain Events
  const char* eventClass = [type isEqualToString:@"beforeinput"] ? "UITextBeforeInputEvent"
                           : [type isEqualToString:@"linkclick"] ? "UITextViewLinkClickEvent"
                                                                 : nullptr;
  return !nacre_bridge::NacreEmitEventSync(view, "UITextView", type, json, eventClass);
}

- (BOOL)textViewShouldBeginEditing:(UITextView*)textView {
  return [self ask:@"beforefocus" view:textView json:nil];
}

- (BOOL)textViewShouldEndEditing:(UITextView*)textView {
  return [self ask:@"beforeblur" view:textView json:nil];
}

- (BOOL)textView:(UITextView*)textView
    shouldChangeTextInRange:(NSRange)range
            replacementText:(NSString*)text {
  if (![self.types containsObject:@"beforeinput"]) return YES;
  NSDictionary* fields = @{
    @"range": @{@"location": @(range.location), @"length": @(range.length)},
    @"replacementString": text ?: @"",
  };
  return [self ask:@"beforeinput"
              view:textView
              json:@(nacre_bridge::EncodeJSON(fields).c_str())];
}

- (UIAction*)textView:(UITextView*)textView
    primaryActionForTextItem:(UITextItem*)textItem
               defaultAction:(UIAction*)defaultAction {
  if (![self.types containsObject:@"linkclick"]) return defaultAction;
  if (textItem.contentType != UITextItemContentTypeLink || textItem.link == nil) {
    return defaultAction;
  }
  const NSRange range = textItem.range;
  NSDictionary* fields = @{
    @"url": textItem.link.absoluteString ?: @"",
    @"range": @{@"location": @(range.location), @"length": @(range.length)},
  };
  // Canceled: return nil, and the system does nothing
  return [self ask:@"linkclick" view:textView json:@(nacre_bridge::EncodeJSON(fields).c_str())]
             ? defaultAction
             : nil;
}

@end

static const void* kNacreTextViewShouldKey = &kNacreTextViewShouldKey;

namespace nacre_bridge {

static NSArray<NSString*>* TextViewShouldEventNames(void) {
  return @[@"beforefocus", @"beforeblur", @"beforeinput", @"linkclick"];
}

static NacreSubscribed TextViewShouldSubscribe(id object, NSString* type, BOOL on,
                                               std::string* error) {
  if (![object isKindOfClass:UITextView.class]) return false;
  // Other names do not belong to this domain: multi-line text input's own four events and the
  // scroll events are taken by other domains
  if (![TextViewShouldEventNames() containsObject:type]) return false;
  UITextView* view = (UITextView*)object;
  NacreTextViewShouldDelegate* part = objc_getAssociatedObject(view, kNacreTextViewShouldKey);
  if (on) {
    if (part == nil) {
      part = [NacreTextViewShouldDelegate new];
      part.types = [NSMutableSet set];
      objc_setAssociatedObject(view, kNacreTextViewShouldKey, part,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      NacreAddDelegatePart(view, part);
    }
    [part.types addObject:type];
  } else if (part != nil) {
    [part.types removeObject:type];
    // When no listener is left, take this party away: the system stops asking and behavior returns
    // to the default
    if (part.types.count == 0) {
      NacreRemoveDelegatePart(view, part);
      objc_setAssociatedObject(view, kNacreTextViewShouldKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
  }
  return true;
}

}  // namespace nacre_bridge

@interface NacreTextViewShouldDomain : NSObject
@end
@implementation NacreTextViewShouldDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "text-view-should";
  d.classes = {UITextView.class};
  d.subscribe = nacre_bridge::TextViewShouldSubscribe;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
