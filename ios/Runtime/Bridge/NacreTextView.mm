// Multi-line text input: UITextView and its NSTextContainer.
//
// One domain per file, holding its branches on every channel; each entry point returns whether it
// claims the call. This domain is **registered** (the +load at the end of the file, see
// NacreRegisterDomain in NacreExtension.h); the core does not know about it, so every function is
// static.
//
// UITextView is a subclass of UIScrollView. The scroll view and view members (contentOffset,
// keyboardDismissMode, frame, becomeFirstResponder...) are not here: this domain says "not mine" to
// every name it does not know, and the dispatcher goes on to ask the core.
//
// The three text events use notifications and do not occupy the delegate. UITextView's delegate and
// UIScrollView's delegate are the same slot (UITextViewDelegate inherits from
// UIScrollViewDelegate), and the core's scroll events put their own object into that slot. The
// three notifications cover the three events exactly:
//
//   focus  ← UITextViewTextDidBeginEditingNotification
//   blur   ← UITextViewTextDidEndEditingNotification
//   input  ← UITextViewTextDidChangeNotification
//
// "Selection changed" has no notification, only a delegate method (textViewDidChangeSelection:). It
// uses NacreAddDelegatePart to add its own delegate object to that slot, side by side with the
// scroll delegate: the methods the two implement do not overlap, and the forwarding object routes
// each method to the side that implements it.
//
//   selectionchange  ← textViewDidChangeSelection:
//
// The nine keyboard properties already exist on UITextField (NacrePropsControl.mm), hard-coded per
// class there. The two classes merely both conform to UITextInputTraits and share no superclass to
// hang them on, so they are written again here; enum conversions use the ones already declared in
// the internal header.

#import "NacreBridge.h"

#import <objc/runtime.h>

namespace nacre_bridge {

// Event name <-> notification name. Uses the string-enum macro: forward lookup when subscribing,
// reverse lookup when dispatching, and check-api.sh also checks the event names in the type
// definitions against this table
// nacre:enum-type TextViewEvent = UITextViewEventType
//
// The last row is not a notification: selectionchange goes through the delegate (see
// TextViewSetSubscription). It is in this table so check-api.sh can check all four names against
// the type definitions together. The string on the right is only a placeholder; nobody posts a
// notification with that name, and subscription claims it before the table lookup
NACRE_STRING_ENUM_MAP(TextViewEvent,
                      @[ @"focus", UITextViewTextDidBeginEditingNotification ],
                      @[ @"blur", UITextViewTextDidEndEditingNotification ],
                      @[ @"input", UITextViewTextDidChangeNotification ],
                      @[ @"selectionchange", @"NacreTextViewSelectionChangeViaDelegate" ])

}  // namespace nacre_bridge

// Notification center observer. Holds no JS functions and does not hold the text view; the text
// view holds it through an associated object, so it goes away together with the text view
@interface NacreTextViewObserver : NSObject
/// Which events are currently subscribed
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreTextViewObserver

- (void)textViewNotified:(NSNotification*)note {
  UITextView* view = [note.object isKindOfClass:UITextView.class] ? note.object : nil;
  NSString* type = nacre_bridge::NameForTextViewEvent(note.name);
  if (view == nil || type == nil) return;
  nacre_bridge::NacreEmitEvent(view, "UITextView", type);
}

- (void)dealloc {
  [NSNotificationCenter.defaultCenter removeObserver:self];
}

@end

static const void* kNacreTextViewObserverKey = &kNacreTextViewObserverKey;

// Selection changed. One party in the delegate slot: it implements only this method, and other
// delegate methods (the scroll ones) are answered by other objects in the slot. Exists only while
// someone listens to selectionchange.
//
// The event carries no selection: read target.selectedRange. Besides, the event reaches JS a turn
// later, so a carried value would only be the value "at that time"
@interface NacreTextViewSelectionDelegate : NSObject <UITextViewDelegate>
@end

@implementation NacreTextViewSelectionDelegate

- (void)textViewDidChangeSelection:(UITextView*)textView {
  nacre_bridge::NacreEmitEvent(textView, "UITextView", @"selectionchange");
}

@end

static const void* kNacreTextViewSelectionDelegateKey = &kNacreTextViewSelectionDelegateKey;

namespace nacre_bridge {

// ---- Construction ----
// Only UITextView can be new'd. NSTextContainer has no public constructor: the only place to get
// one now is textView.textContainer, and one built yourself would have nowhere to go
static bool TextViewConstruct(const std::string& className, const NacreArgs& args,
                              nacre::NativeObjectRef* out, std::string* error) {
  if (className != "UITextView") return false;
  *out = {NacreKeep([[UITextView alloc] init]), className};
  return true;
}

// ---- Taking arguments ----
// The functions below return true when **the value is usable**, so the NACRE_NUM family of macros
// cannot be used inside them (on failure the macros make the enclosing function return "true",
// which means the opposite here)

// Non-negative integers: line counts, a range's location and length. The type is checked by
// RequireInteger; this only handles "must not be negative", which is a range problem with its own
// error message.
//
// The upper bound is clamped to 2^53 - 1 (the largest integer JS represents exactly): native is a
// 64-bit unsigned number, while JS can produce values like 1e300, and converting those directly is
// undefined behavior; when a range's location plus length overflows, UIKit itself also throws
// NSInvalidArgumentException (measured in a probe: selectedRange = (8, NSUIntegerMax) kills the
// process outright). With each number at most 2^53, their sum cannot reach 2^64
static bool TextViewCount(NSString* what, id value, NSUInteger* out, std::string* error) {
  if (!RequireInteger(value, what, error)) return false;
  double d = SafeNumber(value);
  if (d < 0) {
    *error = [NSString stringWithFormat:@"%@ must be a non-negative integer", what].UTF8String;
    return false;
  }
  static const double kLargest = 9007199254740991.0;
  *out = (NSUInteger)(d > kLargest ? kLargest : d);
  return true;
}

// NSRange. What crosses the bridge is { location, length }. Out-of-range values are not handled
// here: UIKit itself does not throw (a location past the end stops at the end, a length past the
// end becomes 0), and we follow it
//
// Not static: the single-line text field's selectedRange (NacreTextFieldDelegate.mm) uses the same
// one and declares it there in one line. It belongs in the internal header, with the other struct
// conversions
bool TextInputRangeFromJSON(NSString* what, id value, NSRange* out, std::string* error) {
  if (![value isKindOfClass:NSDictionary.class]) {
    *error = [NSString stringWithFormat:@"%@ needs an object with location and length", what]
                 .UTF8String;
    return false;
  }
  NSDictionary* dict = (NSDictionary*)value;
  NSUInteger location = 0;
  NSUInteger length = 0;
  if (!TextViewCount([what stringByAppendingString:@".location"], dict[@"location"],
                     &location, error)) {
    return false;
  }
  if (!TextViewCount([what stringByAppendingString:@".length"], dict[@"length"], &length,
                     error)) {
    return false;
  }
  *out = NSMakeRange(location, length);
  return true;
}

// ---- The toolbar above the keyboard: inputAccessoryView ----
// Two functions shared by single-line and multi-line text input (the single-line side declares each
// in one line in NacreTextFieldDelegate.mm, like TextInputRangeFromJSON above).

// Which JS class wraps it when read. Normally unused: the wrapper JS wrote is kept alive by the
// text input's ownership edge and is what reads back. Only when the wrapper is gone (or the view
// did not come from JS) is a new one built with this name
const char* TextInputAccessoryClassName(UIView* view) {
  if ([view isKindOfClass:UIToolbar.class]) return "UIToolbar";
  return "UIView";
}

// Write. responder is a UITextField or a UITextView: each class redeclares this property as
// writable, and there is no common type to accept, so the message is sent to id.
//
// Replacing it while editing: UIKit reads this property only at the moment the text input becomes
// first responder; a later write leaves the old one on screen until reloadInputViews is called (the
// header describes reloadInputViews for exactly this purpose; it does nothing when not first
// responder). JS has no reloadInputViews, so it is done here: a write takes effect immediately.
// Neither "no change without the call" nor "immediate change with the call" has been measured in
// the simulator
void TextInputSetAccessoryView(UIResponder* responder, UIView* accessory) {
  if (responder.inputAccessoryView == accessory) return;
  [(id)responder setInputAccessoryView:accessory];
  if (responder.isFirstResponder) [responder reloadInputViews];
}

static NSDictionary* TextViewRangeToJSON(NSRange range) {
  return @{@"location": @(range.location), @"length": @(range.length)};
}

// How object values are taken. Following Web IDL: objects are not converted, nil is allowed (both
// properties are nullable), and a given object must be of the required class. Returns false when
// the type is wrong, with error already filled in.
// The core macro for the same purpose, NACRE_OBJECT_OR_NIL, is written for functions returning void
// (it does `return;` on failure); this channel returns bool, so it cannot be used
static bool TextViewTypedOrNil(id value, Class cls, const char* className,
                               const std::string& name, std::string* error) {
  if (value == nil || [value isKindOfClass:cls]) return true;
  ObjectTypeError(name, className, true, error);
  return false;
}

// ---- Properties ----
static id ReadTextViewProperty(id object, NSString* key) {
  if ([object isKindOfClass:NSTextContainer.class]) {
    NSTextContainer* box = (NSTextContainer*)object;
    if ([key isEqualToString:@"lineFragmentPadding"]) return @(box.lineFragmentPadding);
    if ([key isEqualToString:@"maximumNumberOfLines"]) return @(box.maximumNumberOfLines);
    if ([key isEqualToString:@"lineBreakMode"]) return NameForLineBreakMode(box.lineBreakMode);
    return nil;
  }
  if (![object isKindOfClass:UITextView.class]) return nil;
  UITextView* view = (UITextView*)object;
  // Measured: with no content it reads as an empty string, not nil; ?: is only a fallback
  if ([key isEqualToString:@"text"]) return view.text ?: @"";
  if ([key isEqualToString:@"hasText"]) return @(view.hasText);
  if ([key isEqualToString:@"textAlignment"]) return NameForTextAlignment(view.textAlignment);
  if ([key isEqualToString:@"textContainerInset"]) {
    return InsetsToJSON(view.textContainerInset);
  }
  if ([key isEqualToString:@"isEditable"]) return @(view.isEditable);
  if ([key isEqualToString:@"isSelectable"]) return @(view.isSelectable);
  if ([key isEqualToString:@"selectedRange"]) return TextViewRangeToJSON(view.selectedRange);
  // The keyboard group. The same enums as the UITextField properties of the same names
  if ([key isEqualToString:@"keyboardType"]) return NameForKeyboardType(view.keyboardType);
  if ([key isEqualToString:@"returnKeyType"]) return NameForReturnKeyType(view.returnKeyType);
  if ([key isEqualToString:@"keyboardAppearance"]) {
    return NameForKeyboardAppearance(view.keyboardAppearance);
  }
  if ([key isEqualToString:@"enablesReturnKeyAutomatically"]) {
    return @(view.enablesReturnKeyAutomatically);
  }
  if ([key isEqualToString:@"isSecureTextEntry"]) return @(view.isSecureTextEntry);
  if ([key isEqualToString:@"autocapitalizationType"]) {
    return NameForTextAutocapitalizationType(view.autocapitalizationType);
  }
  if ([key isEqualToString:@"autocorrectionType"]) {
    return NameForTextAutocorrectionType(view.autocorrectionType);
  }
  if ([key isEqualToString:@"spellCheckingType"]) {
    return NameForTextSpellCheckingType(view.spellCheckingType);
  }
  // nil when never configured; JS reads null
  if ([key isEqualToString:@"textContentType"]) {
    return NameForTextContentType(view.textContentType) ?: (id)NSNull.null;
  }
  return nil;
}

static BOOL WriteTextViewProperty(id object, NSString* key, id value, std::string* error) {
  if ([object isKindOfClass:NSTextContainer.class]) {
    NSTextContainer* box = (NSTextContainer*)object;
    if ([key isEqualToString:@"lineFragmentPadding"]) {
      box.lineFragmentPadding = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"maximumNumberOfLines"]) {
      NSUInteger lines = 0;
      if (TextViewCount(key, value, &lines, error)) box.maximumNumberOfLines = lines;
      return YES;
    }
    if ([key isEqualToString:@"lineBreakMode"]) {
      NSLineBreakMode mode;
      if (!LineBreakModeFromName(value, &mode)) {
        *error = EnumError(key, value, NamesForLineBreakMode());
        return YES;
      }
      box.lineBreakMode = mode;
      return YES;
    }
    return NO;
  }
  if (![object isKindOfClass:UITextView.class]) return NO;
  UITextView* view = (UITextView*)object;
  if ([key isEqualToString:@"text"]) {
    // Already converted to a string on the JS side (null / undefined become an empty string)
    view.text = [value isKindOfClass:NSString.class] ? value : @"";
    return YES;
  }
  if ([key isEqualToString:@"textAlignment"]) {
    NSTextAlignment out;
    if (!TextAlignmentFromName(value, &out)) {
      *error = EnumError(key, value, NamesForTextAlignment());
      return YES;
    }
    view.textAlignment = out;
    return YES;
  }
  if ([key isEqualToString:@"textContainerInset"]) {
    view.textContainerInset = JSONToInsets(value);
    return YES;
  }
  if ([key isEqualToString:@"isEditable"]) {
    view.editable = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"isSelectable"]) {
    view.selectable = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"selectedRange"]) {
    NSRange range;
    if (TextInputRangeFromJSON(key, value, &range, error)) view.selectedRange = range;
    return YES;
  }
  // The keyboard group. Same shape, but **not expanded with a macro**: check-api.sh extracts
  // property names from the string literal after isEqualToString, and a macro would hide it
  if ([key isEqualToString:@"keyboardType"]) {
    UIKeyboardType out;
    if (!KeyboardTypeFromName(value, &out)) {
      *error = EnumError(key, value, NamesForKeyboardType());
      return YES;
    }
    view.keyboardType = out;
    return YES;
  }
  if ([key isEqualToString:@"returnKeyType"]) {
    UIReturnKeyType out;
    if (!ReturnKeyTypeFromName(value, &out)) {
      *error = EnumError(key, value, NamesForReturnKeyType());
      return YES;
    }
    view.returnKeyType = out;
    return YES;
  }
  if ([key isEqualToString:@"keyboardAppearance"]) {
    UIKeyboardAppearance out;
    if (!KeyboardAppearanceFromName(value, &out)) {
      *error = EnumError(key, value, NamesForKeyboardAppearance());
      return YES;
    }
    view.keyboardAppearance = out;
    return YES;
  }
  if ([key isEqualToString:@"enablesReturnKeyAutomatically"]) {
    view.enablesReturnKeyAutomatically = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"isSecureTextEntry"]) {
    view.secureTextEntry = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"autocapitalizationType"]) {
    UITextAutocapitalizationType out;
    if (!TextAutocapitalizationTypeFromName(value, &out)) {
      *error = EnumError(key, value, NamesForTextAutocapitalizationType());
      return YES;
    }
    view.autocapitalizationType = out;
    return YES;
  }
  if ([key isEqualToString:@"autocorrectionType"]) {
    UITextAutocorrectionType out;
    if (!TextAutocorrectionTypeFromName(value, &out)) {
      *error = EnumError(key, value, NamesForTextAutocorrectionType());
      return YES;
    }
    view.autocorrectionType = out;
    return YES;
  }
  if ([key isEqualToString:@"spellCheckingType"]) {
    UITextSpellCheckingType out;
    if (!TextSpellCheckingTypeFromName(value, &out)) {
      *error = EnumError(key, value, NamesForTextSpellCheckingType());
      return YES;
    }
    view.spellCheckingType = out;
    return YES;
  }
  if ([key isEqualToString:@"textContentType"]) {
    if (value == nil || value == NSNull.null) {
      view.textContentType = nil;
      return YES;
    }
    UITextContentType out = nil;
    if (!TextContentTypeFromName(value, &out)) {
      *error = EnumError(key, value, NamesForTextContentType());
      return YES;
    }
    view.textContentType = out;
    return YES;
  }
  return NO;
}

// ---- Object properties: font, color, text container, the toolbar above the keyboard ----
// Colors are strings on the JS side; what crosses the bridge is a UIColor object (strings are
// parsed and pooled in JS, see 16-color.js), so they go through the object channel
static nacre::NativeObjectRef ReadTextViewObjectProperty(id object, const std::string& name) {
  if (![object isKindOfClass:UITextView.class]) return {};
  UITextView* view = (UITextView*)object;
  // Measured: when no font was set it is nil, and it stays nil even after text is set
  if (name == "font") return {NacreKeep(view.font), "UIFont"};
  // Defaults to labelColor; after nil is written it reads nil
  if (name == "textColor") return {NacreKeep(view.textColor), "UIColor"};
  // Measured: every read gives the same object
  if (name == "textContainer") return {NacreKeep(view.textContainer), "NSTextContainer"};
  // nil when never set
  if (name == "inputAccessoryView") {
    UIView* accessory = view.inputAccessoryView;
    return {NacreKeep(accessory), TextInputAccessoryClassName(accessory)};
  }
  return {};
}

static bool WriteTextViewObjectProperty(id object, const std::string& name, id value,
                                        std::string* error) {
  if (![object isKindOfClass:UITextView.class]) return false;
  UITextView* view = (UITextView*)object;
  if (name == "font") {
    if (TextViewTypedOrNil(value, UIFont.class, "UIFont", name, error)) {
      view.font = (UIFont*)value;
    }
    return true;
  }
  if (name == "textColor") {
    if (TextViewTypedOrNil(value, UIColor.class, "UIColor", name, error)) {
      view.textColor = (UIColor*)value;
    }
    return true;
  }
  if (name == "inputAccessoryView") {
    if (TextViewTypedOrNil(value, UIView.class, "UIView", name, error)) {
      TextInputSetAccessoryView(view, (UIView*)value);
    }
    return true;
  }
  return false;
}

// ---- Methods ----
static bool TextViewCallMethod(id object, NSString* sel, const NacreArgs& args,
                               std::string* out, std::string* error) {
  if (![object isKindOfClass:UITextView.class]) return false;
  UITextView* view = (UITextView*)object;
  // These two are UIKeyInput methods: they change the content by the rules of user typing (insert
  // at the cursor, replacing the selection if there is one) and post the "text changed"
  // notification. Writing the text property does not
  if ([sel isEqualToString:@"insertText:"]) {
    *out = "null";
    id text = args.value(0);
    if (![text isKindOfClass:NSString.class]) {
      *error = "insertText: needs a string";
      return true;
    }
    [view insertText:(NSString*)text];
    return true;
  }
  if ([sel isEqualToString:@"deleteBackward"]) {
    [view deleteBackward];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"scrollRangeToVisible:"]) {
    *out = "null";
    NSRange range;
    if (TextInputRangeFromJSON(sel, args.value(0), &range, error)) [view scrollRangeToVisible:range];
    return true;
  }
  return false;
}

// ---- Subscription ----
// Only its own four names are claimed. For other names it says "not mine" and the dispatcher keeps
// asking: the scroll view's eight events are taken by the core scroll branch, so scroll events work
// on text views as usual.

// selectionchange: add a party to the delegate slot, or take it away. The JS side only comes here
// when an event name's listeners go from none to some or from some to none, so no counting is
// needed here
static void TextViewSetSelectionSubscription(UITextView* view, BOOL on) {
  NacreTextViewSelectionDelegate* part =
      objc_getAssociatedObject(view, kNacreTextViewSelectionDelegateKey);
  if (on) {
    if (part != nil) return;   // already subscribed
    part = [NacreTextViewSelectionDelegate new];
    objc_setAssociatedObject(view, kNacreTextViewSelectionDelegateKey, part,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    // Do not write view.delegate directly: the core's scroll delegate is in this slot too
    NacreAddDelegatePart(view, part);
  } else if (part != nil) {
    NacreRemoveDelegatePart(view, part);
    objc_setAssociatedObject(view, kNacreTextViewSelectionDelegateKey, nil,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
}

static NacreSubscribed TextViewSetSubscription(id object, NSString* type, BOOL on, std::string* error) {
  if (![object isKindOfClass:UITextView.class]) return false;
  UITextView* view = (UITextView*)object;
  if ([type isEqualToString:@"selectionchange"]) {
    TextViewSetSelectionSubscription(view, on);
    return true;
  }
  NSString* notification = TextViewEventFromName(type);
  if (notification == nil) return false;
  NacreTextViewObserver* observer = objc_getAssociatedObject(view, kNacreTextViewObserverKey);
  if (on) {
    if (observer == nil) {
      observer = [NacreTextViewObserver new];
      observer.types = [NSMutableSet set];
      objc_setAssociatedObject(view, kNacreTextViewObserverKey, observer,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    if ([observer.types containsObject:type]) return true;   // already subscribed
    [observer.types addObject:type];
    // Filter by sender: the notification's object is that text view
    [NSNotificationCenter.defaultCenter addObserver:observer
                                           selector:@selector(textViewNotified:)
                                               name:notification
                                             object:view];
  } else if (observer != nil && [observer.types containsObject:type]) {
    [observer.types removeObject:type];
    [NSNotificationCenter.defaultCenter removeObserver:observer name:notification object:view];
    // When none are left, release the observer and get back to zero overhead
    if (observer.types.count == 0) {
      objc_setAssociatedObject(view, kNacreTextViewObserverKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
  }
  return true;
}

}  // namespace nacre_bridge

// ---- Registration ----
@interface NacreTextViewDomain : NSObject
@end
@implementation NacreTextViewDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "text-view";
  d.classes = {UITextView.class, NSTextContainer.class};
  d.read = nacre_bridge::ReadTextViewProperty;
  d.write = nacre_bridge::WriteTextViewProperty;
  d.readObject = nacre_bridge::ReadTextViewObjectProperty;
  d.writeObject = nacre_bridge::WriteTextViewObjectProperty;
  d.call = nacre_bridge::TextViewCallMethod;
  d.construct = nacre_bridge::TextViewConstruct;
  d.subscribe = nacre_bridge::TextViewSetSubscription;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
