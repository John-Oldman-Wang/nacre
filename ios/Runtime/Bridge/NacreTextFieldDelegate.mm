// A text field's should... events: the system asks "should it?", and preventDefault() in a listener
// means "no". The first user of synchronous callbacks.
//
// The five BOOL-returning methods of UITextFieldDelegate each map to a **cancelable** event,
// dispatched synchronously (NacreEmitEventSync); the answer goes back to the system only after the
// listeners have run:
//
//   beforefocus   ← textFieldShouldBeginEditing:   cancel = do not start editing
//   beforeblur    ← textFieldShouldEndEditing:     cancel = do not end editing
//   beforeinput   ← textField:shouldChangeCharactersInRange:replacementString:
//                                                  cancel = this change does not happen
//   beforeclear   ← textFieldShouldClear:          cancel = do not clear
//   beforereturn  ← textFieldShouldReturn:         cancel = ignore this return key
//
// No listener, or a listener that throws, counts as "yes", the same as having no delegate.
//
// The same delegate object also has a notification that asks for no answer, dispatched on the next
// turn like ordinary events:
//
//   selectionchange  ← textFieldDidChangeSelection:  the selection or cursor position changed
//
// This domain is registered (the +load at the end of the file). The text field's other events (the
// input group) go through UIControl's target-action, in the core; this file only claims the six
// names above and returns "not mine" for others so they fall through to the core's control branch.
// The delegate is lazy: when none of the six has a listener, no delegate is set and the system
// never asks.
//
// Additional text field members also live in this file (the core's hard-coded per-class part is in
// NacrePropsControl.mm, which this domain does not touch), all placed before subscription:
//   selectedRange        the selection
//   inputAccessoryView   the toolbar above the keyboard
//   hasText / insertText: / deleteBackward
//                        change the content by the rules of user typing, shaped like the
//                        members of the same names on UITextView
//
// Selection: UIKit gives text fields selectedTextRange (a UITextRange whose ends are opaque
// UITextPositions); here it is converted to UTF-16 code unit offsets from the start of the
// document, so the JS side sees an NSRange just like on UITextView and never touches UITextRange /
// UITextPosition.

#import "NacreBridge.h"

#import <objc/runtime.h>

// Associated-object key: UITextField -> NacreTextFieldDelegate.
// textField.delegate is weak, so the delegate object is kept alive by this association
static const void* kNacreTextFieldDelegateKey = &kNacreTextFieldDelegateKey;

@interface NacreTextFieldDelegate : NSObject <UITextFieldDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreTextFieldDelegate

// Return the BOOL the system wants: YES unless a listener canceled
- (BOOL)ask:(NSString*)type field:(UITextField*)field json:(NSString*)json {
  if (![self.types containsObject:type]) return YES;
  // Only beforeinput carries fields; the others are plain Events
  const char* eventClass = [type isEqualToString:@"beforeinput"] ? "UITextBeforeInputEvent" : nullptr;
  return !nacre_bridge::NacreEmitEventSync(field, "UITextField", type, json, eventClass);
}

- (BOOL)textFieldShouldBeginEditing:(UITextField*)textField {
  return [self ask:@"beforefocus" field:textField json:nil];
}

- (BOOL)textFieldShouldEndEditing:(UITextField*)textField {
  return [self ask:@"beforeblur" field:textField json:nil];
}

// iOS 26 added a version that takes multiple ranges (...InRanges:). When both are implemented the
// system only calls the new one, so only this single-range one is implemented: the header marks it
// as to be deprecated, and it is still called as usual for now
- (BOOL)textField:(UITextField*)textField
    shouldChangeCharactersInRange:(NSRange)range
                replacementString:(NSString*)string {
  if (![self.types containsObject:@"beforeinput"]) return YES;
  NSDictionary* fields = @{
    @"range": @{@"location": @(range.location), @"length": @(range.length)},
    @"replacementString": string ?: @"",
  };
  return [self ask:@"beforeinput"
             field:textField
              json:@(nacre_bridge::EncodeJSON(fields).c_str())];
}

- (BOOL)textFieldShouldClear:(UITextField*)textField {
  return [self ask:@"beforeclear" field:textField json:nil];
}

- (BOOL)textFieldShouldReturn:(UITextField*)textField {
  return [self ask:@"beforereturn" field:textField json:nil];
}

// The selection changed. The system does not wait for an answer, so this is not a synchronous
// callback: it is dispatched on the next turn like ordinary events.
// The event carries no selection: read target.selectedRange
- (void)textFieldDidChangeSelection:(UITextField*)textField {
  if (![self.types containsObject:@"selectionchange"]) return;
  nacre_bridge::NacreEmitEvent(textField, "UITextField", @"selectionchange");
}

@end

namespace nacre_bridge {

// Defined in NacreTextView.mm: the one used by UITextView.selectedRange, so both sides share the
// same validation and error messages. The internal header is not changed for this, so it is
// declared here in one line; a signature mismatch fails at link time
bool TextInputRangeFromJSON(NSString* what, id value, NSRange* out, std::string* error);
// Same as above: the toolbar above the keyboard, shared by both kinds of text input (definition and
// notes in NacreTextView.mm)
const char* TextInputAccessoryClassName(UIView* view);
void TextInputSetAccessoryView(UIResponder* responder, UIView* accessory);

// ---- Selection ----
// Same shape as UITextView.selectedRange: a read always gives a range, and a write does not care
// whether editing is in progress.
//
// Measured (iPhone Air, iOS 27.2), selectedTextRange is not nil when not editing: a text field that
// was never edited reads (0, 0), and writing (0, 3) while not editing reads back (0, 3).
//
// The two nil branches below are fallbacks and **have never been observed**: a read gives (0, 0),
// and a write does nothing and reports no error.
static id ReadTextFieldInputProperty(id object, NSString* key) {
  if (![object isKindOfClass:UITextField.class]) return nil;
  UITextField* field = (UITextField*)object;
  // UIKeyInput's property: whether there is content. The same as UITextView.hasText
  if ([key isEqualToString:@"hasText"]) return @(field.hasText);
  if (![key isEqualToString:@"selectedRange"]) return nil;
  UITextRange* selected = field.selectedTextRange;
  if (selected == nil) return @{@"location": @0, @"length": @0};
  // UITextField positions count UTF-16 code units, the same unit as NSString indexes
  NSInteger location = [field offsetFromPosition:field.beginningOfDocument
                                      toPosition:selected.start];
  NSInteger length = [field offsetFromPosition:selected.start toPosition:selected.end];
  // By the interface contract these two numbers are never negative; if they somehow are, they are
  // still not handed to JS (NSRange's fields are non-negative integers, and the JS side throws when
  // building the struct)
  return @{@"location": @(MAX(location, (NSInteger)0)), @"length": @(MAX(length, (NSInteger)0))};
}

static BOOL WriteTextFieldInputProperty(id object, NSString* key, id value,
                                        std::string* error) {
  if (![object isKindOfClass:UITextField.class]) return NO;
  if (![key isEqualToString:@"selectedRange"]) return NO;
  UITextField* field = (UITextField*)object;
  NSRange range;
  // Wrong type, negative fields: the same validation as UITextView.selectedRange
  if (!TextInputRangeFromJSON(key, value, &range, error)) return YES;
  // Out of range does not throw. UITextView's rule is UIKit's own (measured: a location past the
  // end stops at the end, and a length past the end becomes 0 rather than being truncated to the
  // end); for text fields the position is computed by us and follows the same rule, so writing the
  // same out-of-range range on both classes reads back the same
  const NSUInteger total = field.text.length;
  if (range.location > total) {
    range = NSMakeRange(total, 0);
  } else if (range.length > total - range.location) {
    range.length = 0;
  }
  UITextPosition* start = [field positionFromPosition:field.beginningOfDocument
                                               offset:(NSInteger)range.location];
  UITextPosition* end = start == nil ? nil
                                     : [field positionFromPosition:start
                                                            offset:(NSInteger)range.length];
  // The position has already been clamped to the content, so in principle it always converts. If it
  // does not (never observed), do nothing, the same way UIKit treats a selection it cannot set,
  // with no error
  if (start == nil || end == nil) return YES;
  field.selectedTextRange = [field textRangeFromPosition:start toPosition:end];
  return YES;
}

// ---- The toolbar above the keyboard ----
// Shaped like the search bar's property of the same name (NacreBars.mm): reads and writes go
// through the object channel, the value is a UIView or nil, and a wrong type fills in an error. The
// text field holds it strongly, and the JS side records an ownership edge
static nacre::NativeObjectRef ReadTextFieldObjectProperty(id object, const std::string& name) {
  if (![object isKindOfClass:UITextField.class]) return {};
  if (name != "inputAccessoryView") return {};
  UIView* accessory = ((UITextField*)object).inputAccessoryView;
  return {NacreKeep(accessory), TextInputAccessoryClassName(accessory)};
}

static bool WriteTextFieldObjectProperty(id object, const std::string& name, id value,
                                         std::string* error) {
  if (![object isKindOfClass:UITextField.class]) return false;
  if (name != "inputAccessoryView") return false;
  if (value != nil && ![value isKindOfClass:UIView.class]) {
    ObjectTypeError(name, "UIView", true, error);
    return true;
  }
  TextInputSetAccessoryView((UITextField*)object, (UIView*)value);
  return true;
}

// ---- Methods: change the content by the rules of user typing ----
// UIKeyInput's two methods, which UITextField has because it conforms to UITextInput. The same
// shape as UITextView's two branches in NacreTextView.mm: insert at the selection, replacing it if
// there is one; the argument has already been converted to a string on the JS side, and is only
// validated here.
//
// What happens when called while not editing, whether input (EditingChanged) is dispatched, and
// whether the delegate is asked are all left to UIKit; nothing is blocked or added here. These have
// not been measured in the simulator
static bool TextFieldCallMethod(id object, NSString* sel, const NacreArgs& args,
                                std::string* out, std::string* error) {
  if (![object isKindOfClass:UITextField.class]) return false;
  UITextField* field = (UITextField*)object;
  if ([sel isEqualToString:@"insertText:"]) {
    *out = "null";
    id text = args.value(0);
    if (![text isKindOfClass:NSString.class]) {
      *error = "insertText: needs a string";
      return true;
    }
    [field insertText:(NSString*)text];
    return true;
  }
  if ([sel isEqualToString:@"deleteBackward"]) {
    [field deleteBackward];
    *out = "null";
    return true;
  }
  return false;
}

// ---- Subscription ----
static NSArray<NSString*>* TextFieldDelegateEventNames(void) {
  return @[@"beforefocus", @"beforeblur", @"beforeinput", @"beforeclear",
           @"beforereturn", @"selectionchange"];
}

static NacreSubscribed TextFieldDelegateSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  if (![object isKindOfClass:UITextField.class]) return false;
  // Other names do not belong to this domain: control events are in the core, which also reports
  // wrong names
  if (![TextFieldDelegateEventNames() containsObject:type]) return false;
  UITextField* field = (UITextField*)object;
  NacreTextFieldDelegate* d = objc_getAssociatedObject(field, kNacreTextFieldDelegateKey);
  if (on) {
    if (d == nil) {
      d = [NacreTextFieldDelegate new];
      d.types = [NSMutableSet set];
      objc_setAssociatedObject(field, kNacreTextFieldDelegateKey, d,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      field.delegate = d;
    }
    [d.types addObject:type];
  } else if (d != nil) {
    [d.types removeObject:type];
    // When no listener is left, remove the delegate: the system stops asking and behavior returns
    // to the default
    if (d.types.count == 0) {
      if (field.delegate == d) field.delegate = nil;
      objc_setAssociatedObject(field, kNacreTextFieldDelegateKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
  }
  return true;
}

}  // namespace nacre_bridge

@interface NacreTextFieldDelegateDomain : NSObject
@end
@implementation NacreTextFieldDelegateDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "text-field-delegate";
  d.classes = {UITextField.class};
  d.read = nacre_bridge::ReadTextFieldInputProperty;
  d.write = nacre_bridge::WriteTextFieldInputProperty;
  d.readObject = nacre_bridge::ReadTextFieldObjectProperty;
  d.writeObject = nacre_bridge::WriteTextFieldObjectProperty;
  d.call = nacre_bridge::TextFieldCallMethod;
  d.subscribe = nacre_bridge::TextFieldDelegateSubscribe;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
