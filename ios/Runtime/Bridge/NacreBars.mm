// Two bar-shaped views: UIToolbar (toolbar) and UISearchBar (search bar).
//
// One domain per file, holding its branches on every channel; each entry point returns whether it
// claims the call. This domain is **registered** (the +load at the end of the file, see
// NacreRegisterDomain in NacreExtension.h); the core does not know about it, so every function is
// static.
//
// Both classes are UIView subclasses, not UIControl. The UIView members (frame, isHidden,
// sizeToFit, becomeFirstResponder...) are not here: this domain says "not mine" to every name it
// does not know, and the dispatcher goes on to ask the core view domain.
//
// The search bar's events come from the eight methods of its delegate (UISearchBarDelegate) that
// **only notify and return nothing**. This domain installs the delegate itself:
// UISearchBar.delegate is the search bar's own slot, not shared with anyone else. The ones that
// must return a BOOL synchronously (shouldBeginEditing, shouldEndEditing, shouldChangeTextInRanges)
// need a synchronous callback and are not bound.
//
// Not bound:
//   - The appearance objects (standardAppearance etc., UIToolbarAppearance)
//   - Every method that swaps an image (background image, shadow image, the icons inside the search
//     bar, the scope button images)
//   - UISearchBar's two UIOffset properties and setPositionAdjustment:...: JS has no UIOffset
//     struct yet
//   - The scope buttons' text attributes (needs the NSAttributedString keys first)
//   - barPosition and its delegate method positionForBar: (needs a synchronous return value)
//   - The UITextInputTraits members beyond the nine (the smartQuotesType group,
//     inlinePredictionType, passwordRules, writingToolsBehavior...): text fields and text views
//     lack them too; all three get them together
//   - inputAssistantItem, lookToDictateEnabled

#import "NacreBridge.h"

#import <objc/runtime.h>

// Associated-object key: UISearchBar -> NacreSearchBarDelegate.
// searchBar.delegate is weak, so this association keeps the delegate alive
static const void* kNacreSearchBarDelegateKey = &kNacreSearchBarDelegateKey;

// The search bar's trampoline: the runtime acts as the delegate itself, **holds no JS functions**,
// and only records which event names are subscribed. The search bar holds it through the associated
// object; it has no reference back to the search bar, so there is no cycle
@interface NacreSearchBarDelegate : NSObject <UISearchBarDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

namespace nacre_bridge {

// The name carries a Bars prefix: the functions this macro defines are not static, and if another
// domain also builds a table for UIBarStyle (the navigation bar will sooner or later), the names
// must not collide.
// The header's other two values (BlackOpaque = 1, BlackTranslucent = 2) are deprecated since iOS 13
// and not bound
NACRE_ENUM_MAP(BarsBarStyle, UIBarStyle,
               @"default": @(UIBarStyleDefault),
               @"black": @(UIBarStyleBlack))

NACRE_ENUM_MAP(BarsSearchBarStyle, UISearchBarStyle,
               @"default": @(UISearchBarStyleDefault),
               @"prominent": @(UISearchBarStyleProminent),
               @"minimal": @(UISearchBarStyleMinimal))

// Search bar event names, one per delegate method:
//   focus              searchBarTextDidBeginEditing:
//   blur               searchBarTextDidEndEditing:
//   input              searchBar:textDidChange:
//   search             searchBarSearchButtonClicked:
//   cancel             searchBarCancelButtonClicked:
//   bookmarkclick      searchBarBookmarkButtonClicked:
//   resultslistclick   searchBarResultsListButtonClicked:
//   scopechange        searchBar:selectedScopeButtonIndexDidChange:
static NSArray<NSString*>* SearchBarEventNames() {
  static NSArray<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    names = @[
      @"focus", @"blur", @"input", @"search",
      @"cancel", @"bookmarkclick", @"resultslistclick",
      @"scopechange"
    ];
  });
  return names;
}

}  // namespace nacre_bridge

// None of the events carry data. The rule is "carry it only if it cannot be read back later": the
// text and the selected scope can be read from the search bar when the event is dispatched (text /
// selectedScopeButtonIndex), and what is read is the value at that moment
@implementation NacreSearchBarDelegate

- (void)emit:(NSString*)type from:(UISearchBar*)searchBar {
  if (![self.types containsObject:type]) return;
  nacre_bridge::NacreEmitEvent(searchBar, "UISearchBar", type);
}

- (void)searchBarTextDidBeginEditing:(UISearchBar*)searchBar {
  [self emit:@"focus" from:searchBar];
}
- (void)searchBarTextDidEndEditing:(UISearchBar*)searchBar {
  [self emit:@"blur" from:searchBar];
}
- (void)searchBar:(UISearchBar*)searchBar textDidChange:(NSString*)searchText {
  [self emit:@"input" from:searchBar];
}
- (void)searchBarSearchButtonClicked:(UISearchBar*)searchBar {
  [self emit:@"search" from:searchBar];
}
- (void)searchBarCancelButtonClicked:(UISearchBar*)searchBar {
  [self emit:@"cancel" from:searchBar];
}
- (void)searchBarBookmarkButtonClicked:(UISearchBar*)searchBar {
  [self emit:@"bookmarkclick" from:searchBar];
}
- (void)searchBarResultsListButtonClicked:(UISearchBar*)searchBar {
  [self emit:@"resultslistclick" from:searchBar];
}
- (void)searchBar:(UISearchBar*)searchBar selectedScopeButtonIndexDidChange:(NSInteger)selectedScope {
  [self emit:@"scopechange" from:searchBar];
}

@end

namespace nacre_bridge {

// ---- Construction ----
// Both go through init. Measured: the frame after init is 0x0; the height comes from the size they
// want (intrinsicContentSize: the toolbar is 48 in an app and 44 in a probe without UIApplication,
// the search bar 64) or from sizeToFit
static bool BarsConstruct(const std::string& className, const NacreArgs& args,
                          nacre::NativeObjectRef* out, std::string* error) {
  if (className == "UIToolbar") {
    *out = {NacreKeep([[UIToolbar alloc] init]), className};
    return true;
  }
  if (className == "UISearchBar") {
    *out = {NacreKeep([[UISearchBar alloc] init]), className};
    return true;
  }
  return false;
}

// ---- Subscription ----
// Lazy: the delegate is installed when the first event name gets a listener and removed when the
// last one goes away.
// The toolbar has no events of its own and does not claim any (it only has the inherited
// traitchange, which is claimed by name before dispatch reaches the domains)
static NacreSubscribed BarsSetSubscription(id object, NSString* type, BOOL on, std::string* error) {
  if (![object isKindOfClass:UISearchBar.class]) return false;
  UISearchBar* bar = (UISearchBar*)object;
  if (![SearchBarEventNames() containsObject:type]) {
    return NacreSubscribed::UnknownEvent;
  }
  NacreSearchBarDelegate* hop = objc_getAssociatedObject(bar, kNacreSearchBarDelegateKey);
  if (on) {
    if (hop == nil) {
      hop = [NacreSearchBarDelegate new];
      hop.types = [NSMutableSet set];
      objc_setAssociatedObject(bar, kNacreSearchBarDelegateKey, hop,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      bar.delegate = hop;
    }
    [hop.types addObject:type];
  } else if (hop != nil) {
    [hop.types removeObject:type];
    if (hop.types.count == 0) {
      bar.delegate = nil;
      objc_setAssociatedObject(bar, kNacreSearchBarDelegateKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
  }
  return true;
}

// ---- Properties ----
static id ReadBarsProperty(id object, NSString* key) {
  if ([object isKindOfClass:UIToolbar.class]) {
    UIToolbar* bar = (UIToolbar*)object;
    // The deprecated BlackTranslucent (value 2) cannot be written from JS; if the system hands it
    // out itself, it reads as black
    if ([key isEqualToString:@"barStyle"]) return NameForBarsBarStyle(bar.barStyle) ?: @"black";
    if ([key isEqualToString:@"isTranslucent"]) return @(bar.isTranslucent);
    return nil;
  }
  if ([object isKindOfClass:UISearchBar.class]) {
    UISearchBar* bar = (UISearchBar*)object;
    // Measured: when never set it is an empty string, not nil; writing nil also reads back as an
    // empty string
    if ([key isEqualToString:@"text"]) return bar.text ?: @"";
    if ([key isEqualToString:@"placeholder"]) return bar.placeholder ?: NSNull.null;
    if ([key isEqualToString:@"prompt"]) return bar.prompt ?: NSNull.null;
    if ([key isEqualToString:@"barStyle"]) return NameForBarsBarStyle(bar.barStyle) ?: @"black";
    if ([key isEqualToString:@"searchBarStyle"]) {
      return NameForBarsSearchBarStyle(bar.searchBarStyle) ?: @"default";
    }
    if ([key isEqualToString:@"isTranslucent"]) return @(bar.isTranslucent);
    if ([key isEqualToString:@"showsCancelButton"]) return @(bar.showsCancelButton);
    if ([key isEqualToString:@"showsBookmarkButton"]) return @(bar.showsBookmarkButton);
    if ([key isEqualToString:@"showsSearchResultsButton"]) {
      return @(bar.showsSearchResultsButton);
    }
    if ([key isEqualToString:@"isSearchResultsButtonSelected"]) {
      return @(bar.isSearchResultsButtonSelected);
    }
    // nil when never set. nil and an empty array behave the same; JS always sees an empty array
    if ([key isEqualToString:@"scopeButtonTitles"]) return bar.scopeButtonTitles ?: @[];
    if ([key isEqualToString:@"selectedScopeButtonIndex"]) {
      return @(bar.selectedScopeButtonIndex);
    }
    if ([key isEqualToString:@"showsScopeBar"]) return @(bar.showsScopeBar);
    if ([key isEqualToString:@"isEnabled"]) return @(bar.isEnabled);
    // ---- Keyboard settings (UITextInputTraits) ----
    // The same nine as on UITextView, with the same enum tables (NacreEnumsInput.mm).
    // All nine are **read and written on the search bar directly**, not through searchTextField:
    // UISearchBar publicly conforms to UITextInputTraits and forwards these messages to a settings
    // object it shares with searchTextField (measured: it implements only setKeyboardAppearance:
    // itself, the rest goes through forwardingTargetForSelector:), so both sides read the same
    // values.
    if ([key isEqualToString:@"keyboardType"]) return NameForKeyboardType(bar.keyboardType);
    if ([key isEqualToString:@"returnKeyType"]) return NameForReturnKeyType(bar.returnKeyType);
    if ([key isEqualToString:@"keyboardAppearance"]) {
      return NameForKeyboardAppearance(bar.keyboardAppearance);
    }
    if ([key isEqualToString:@"enablesReturnKeyAutomatically"]) {
      return @(bar.enablesReturnKeyAutomatically);
    }
    if ([key isEqualToString:@"isSecureTextEntry"]) return @(bar.isSecureTextEntry);
    if ([key isEqualToString:@"autocapitalizationType"]) {
      return NameForTextAutocapitalizationType(bar.autocapitalizationType);
    }
    if ([key isEqualToString:@"autocorrectionType"]) {
      return NameForTextAutocorrectionType(bar.autocorrectionType);
    }
    if ([key isEqualToString:@"spellCheckingType"]) {
      return NameForTextSpellCheckingType(bar.spellCheckingType);
    }
    // nil when never configured; JS reads null
    if ([key isEqualToString:@"textContentType"]) {
      return NameForTextContentType(bar.textContentType) ?: (id)NSNull.null;
    }
    return nil;
  }
  return nil;
}

// How strings are taken. Conversion is already done on the JS side; this only validates: a nullable
// property accepts a string or null, a non-nullable one accepts only a string. Returns false when
// the value is unusable (error is already filled in)
static bool TextValue(id value, NSString* what, bool nullable, NSString** out,
                      std::string* error) {
  if ([value isKindOfClass:NSString.class]) {
    *out = value;
    return true;
  }
  if (nullable && (value == nil || value == NSNull.null)) {
    *out = nil;
    return true;
  }
  *error = [NSString stringWithFormat:@"%@ must be a string%@", what,
                                      nullable ? @" or null" : @""].UTF8String;
  return false;
}

static BOOL WriteBarsProperty(id object, NSString* key, id value, std::string* error) {
  if ([object isKindOfClass:UIToolbar.class]) {
    UIToolbar* bar = (UIToolbar*)object;
    if ([key isEqualToString:@"barStyle"]) {
      UIBarStyle style;
      if (!BarsBarStyleFromName(value, &style)) {
        *error = EnumError(key, value, NamesForBarsBarStyle());
        return YES;
      }
      bar.barStyle = style;
      return YES;
    }
    if ([key isEqualToString:@"isTranslucent"]) {
      bar.translucent = NACRE_BOOL(value, key);
      return YES;
    }
    return NO;
  }
  if ([object isKindOfClass:UISearchBar.class]) {
    UISearchBar* bar = (UISearchBar*)object;
    NSString* text = nil;
    if ([key isEqualToString:@"text"]) {
      if (TextValue(value, key, false, &text, error)) bar.text = text;
      return YES;
    }
    if ([key isEqualToString:@"placeholder"]) {
      if (TextValue(value, key, true, &text, error)) bar.placeholder = text;
      return YES;
    }
    if ([key isEqualToString:@"prompt"]) {
      if (TextValue(value, key, true, &text, error)) bar.prompt = text;
      return YES;
    }
    if ([key isEqualToString:@"barStyle"]) {
      UIBarStyle style;
      if (!BarsBarStyleFromName(value, &style)) {
        *error = EnumError(key, value, NamesForBarsBarStyle());
        return YES;
      }
      bar.barStyle = style;
      return YES;
    }
    if ([key isEqualToString:@"searchBarStyle"]) {
      UISearchBarStyle style;
      if (!BarsSearchBarStyleFromName(value, &style)) {
        *error = EnumError(key, value, NamesForBarsSearchBarStyle());
        return YES;
      }
      bar.searchBarStyle = style;
      return YES;
    }
    if ([key isEqualToString:@"isTranslucent"]) {
      bar.translucent = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"showsCancelButton"]) {
      bar.showsCancelButton = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"showsBookmarkButton"]) {
      bar.showsBookmarkButton = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"showsSearchResultsButton"]) {
      bar.showsSearchResultsButton = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"isSearchResultsButtonSelected"]) {
      bar.searchResultsButtonSelected = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"scopeButtonTitles"]) {
      if (value == nil || value == NSNull.null) {
        bar.scopeButtonTitles = nil;
        return YES;
      }
      if (![value isKindOfClass:NSArray.class]) {
        *error = "scopeButtonTitles must be an array of strings or null";
        return YES;
      }
      for (id title in (NSArray*)value) {
        if (![title isKindOfClass:NSString.class]) {
          *error = "scopeButtonTitles must be an array of strings or null";
          return YES;
        }
      }
      bar.scopeButtonTitles = value;
      return YES;
    }
    // No range check: measured, UIKit stores out-of-range values as given (write 7, read 7; write
    // -1, read -1), without an error and without changing anything else. That is the platform's own
    // handling, and we follow it
    if ([key isEqualToString:@"selectedScopeButtonIndex"]) {
      bar.selectedScopeButtonIndex = NACRE_INT(value, key);
      return YES;
    }
    if ([key isEqualToString:@"showsScopeBar"]) {
      bar.showsScopeBar = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"isEnabled"]) {
      bar.enabled = NACRE_BOOL(value, key);
      return YES;
    }
    // ---- Keyboard settings ----
    // Same shape, but **not expanded with a macro**: check-api.sh extracts property names from the
    // string literal after isEqualToString, and a macro would hide it.
    // Wrong enum name: look the name up first; if it is not found, fill in the error and return
    // before the search bar has been touched. "The value stays unchanged" relies on this order (the
    // entry point turns a property-slot error into a warning)
    if ([key isEqualToString:@"keyboardType"]) {
      UIKeyboardType out;
      if (!KeyboardTypeFromName(value, &out)) {
        *error = EnumError(key, value, NamesForKeyboardType());
        return YES;
      }
      bar.keyboardType = out;
      return YES;
    }
    if ([key isEqualToString:@"returnKeyType"]) {
      UIReturnKeyType out;
      if (!ReturnKeyTypeFromName(value, &out)) {
        *error = EnumError(key, value, NamesForReturnKeyType());
        return YES;
      }
      bar.returnKeyType = out;
      return YES;
    }
    if ([key isEqualToString:@"keyboardAppearance"]) {
      UIKeyboardAppearance out;
      if (!KeyboardAppearanceFromName(value, &out)) {
        *error = EnumError(key, value, NamesForKeyboardAppearance());
        return YES;
      }
      bar.keyboardAppearance = out;
      return YES;
    }
    if ([key isEqualToString:@"enablesReturnKeyAutomatically"]) {
      bar.enablesReturnKeyAutomatically = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"isSecureTextEntry"]) {
      bar.secureTextEntry = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"autocapitalizationType"]) {
      UITextAutocapitalizationType out;
      if (!TextAutocapitalizationTypeFromName(value, &out)) {
        *error = EnumError(key, value, NamesForTextAutocapitalizationType());
        return YES;
      }
      bar.autocapitalizationType = out;
      return YES;
    }
    if ([key isEqualToString:@"autocorrectionType"]) {
      UITextAutocorrectionType out;
      if (!TextAutocorrectionTypeFromName(value, &out)) {
        *error = EnumError(key, value, NamesForTextAutocorrectionType());
        return YES;
      }
      bar.autocorrectionType = out;
      return YES;
    }
    if ([key isEqualToString:@"spellCheckingType"]) {
      UITextSpellCheckingType out;
      if (!TextSpellCheckingTypeFromName(value, &out)) {
        *error = EnumError(key, value, NamesForTextSpellCheckingType());
        return YES;
      }
      bar.spellCheckingType = out;
      return YES;
    }
    if ([key isEqualToString:@"textContentType"]) {
      if (value == nil || value == NSNull.null) {
        bar.textContentType = nil;
        return YES;
      }
      UITextContentType out = nil;
      if (!TextContentTypeFromName(value, &out)) {
        *error = EnumError(key, value, NamesForTextContentType());
        return YES;
      }
      bar.textContentType = out;
      return YES;
    }
    return NO;
  }
  return NO;
}

// ---- Object properties ----
// Colors are strings on the JS side; what crosses the bridge is a UIColor object (strings are
// parsed and pooled in JS, see 16-color.js), so they go through the object channel

// Which JS class wraps the view above the keyboard when it is read. Normally unused: the wrapper JS
// wrote is kept alive by the search bar's ownership edge and is what reads back. Only reached when
// the system put one there itself
static const char* AccessoryClassName(UIView* view) {
  if ([view isKindOfClass:UIToolbar.class]) return "UIToolbar";
  if ([view isKindOfClass:UISearchBar.class]) return "UISearchBar";
  return "UIView";
}

static nacre::NativeObjectRef ReadBarsObjectProperty(id object, const std::string& name) {
  if ([object isKindOfClass:UIToolbar.class]) {
    UIToolbar* bar = (UIToolbar*)object;
    // null_resettable: always has a value when read; when never set it is the inherited one
    if (name == "tintColor") return {NacreKeep(bar.tintColor), "UIColor"};
    if (name == "barTintColor") return {NacreKeep(bar.barTintColor), "UIColor"};
    return {};
  }
  if ([object isKindOfClass:UISearchBar.class]) {
    UISearchBar* bar = (UISearchBar*)object;
    if (name == "tintColor") return {NacreKeep(bar.tintColor), "UIColor"};
    if (name == "barTintColor") return {NacreKeep(bar.barTintColor), "UIColor"};
    // The system class is UISearchTextField (measured: what we get is its private subclass
    // UISearchBarTextField), a subclass of UITextField. Wrapped as UITextField: the extras it adds
    // (search tokens, search suggestions) are not bound yet
    if (name == "searchTextField") return {NacreKeep(bar.searchTextField), "UITextField"};
    if (name == "inputAccessoryView") {
      UIView* accessory = bar.inputAccessoryView;
      return {NacreKeep(accessory), AccessoryClassName(accessory)};
    }
    return {};
  }
  return {};
}

// How object values are taken. Following Web IDL: objects are not converted, nil is allowed (all
// these properties are nullable), and a given object must be of the required class. Returns false
// when the type is wrong, with error already filled in.
// The core macro for the same purpose, NACRE_OBJECT_OR_NIL, is written for functions returning void
// (it does `return;` on failure); this channel returns bool, so it cannot be used
static bool TypedOrNil(id value, Class cls, const char* className, const std::string& name,
                       std::string* error) {
  if (value == nil || [value isKindOfClass:cls]) return true;
  ObjectTypeError(name, className, true, error);
  return false;
}

static bool WriteBarsObjectProperty(id object, const std::string& name, id value,
                                    std::string* error) {
  if ([object isKindOfClass:UIToolbar.class]) {
    UIToolbar* bar = (UIToolbar*)object;
    if (name == "tintColor") {
      // Writing nil falls back to the inherited color; it does not mean "no color"
      if (TypedOrNil(value, UIColor.class, "UIColor", name, error)) {
        bar.tintColor = (UIColor*)value;
      }
      return true;
    }
    if (name == "barTintColor") {
      if (TypedOrNil(value, UIColor.class, "UIColor", name, error)) {
        bar.barTintColor = (UIColor*)value;
      }
      return true;
    }
    return false;
  }
  if ([object isKindOfClass:UISearchBar.class]) {
    UISearchBar* bar = (UISearchBar*)object;
    if (name == "tintColor") {
      if (TypedOrNil(value, UIColor.class, "UIColor", name, error)) {
        bar.tintColor = (UIColor*)value;
      }
      return true;
    }
    if (name == "barTintColor") {
      if (TypedOrNil(value, UIColor.class, "UIColor", name, error)) {
        bar.barTintColor = (UIColor*)value;
      }
      return true;
    }
    if (name == "inputAccessoryView") {
      if (TypedOrNil(value, UIView.class, "UIView", name, error)) {
        bar.inputAccessoryView = (UIView*)value;
      }
      return true;
    }
    return false;
  }
  return false;
}

// ---- Object arrays: the toolbar's items ----
static void ReadBarsObjectArray(id object, const std::string& name,
                                std::vector<nacre::NativeObjectRef>& refs) {
  if ([object isKindOfClass:UIToolbar.class] && name == "items") {
    // nil when never set; iterating nil yields nothing
    for (UIBarButtonItem* item in ((UIToolbar*)object).items) {
      refs.push_back({NacreKeep(item), "UIBarButtonItem"});
    }
  }
}

// Each one must be a UIBarButtonItem; a null pointer (null, a number or a string from JS) is not
// accepted either
static bool WriteBarsObjectArray(id object, const std::string& name,
                                 const std::vector<void*>& values, std::string* error) {
  if ([object isKindOfClass:UIToolbar.class] && name == "items") {
    NSMutableArray<UIBarButtonItem*>* items = [NSMutableArray array];
    for (void* ptr : values) {
      id item = (__bridge id)ptr;
      if (![item isKindOfClass:UIBarButtonItem.class]) {
        *error = "items needs an array of UIBarButtonItem";
        return true;
      }
      [items addObject:item];
    }
    ((UIToolbar*)object).items = items;
    return true;
  }
  return false;
}

// ---- Methods ----
static bool BarsCallMethod(id object, NSString* sel, const NacreArgs& args, std::string* out,
                           std::string* error) {
  if ([object isKindOfClass:UIToolbar.class]) {
    // Argument layout: animated first, then one handle per item (variable number of items)
    if ([sel isEqualToString:@"setItems:animated:"]) {
      *out = "null";
      BOOL animated = NACRE_BOOL(args.value(0), @"animated");
      const size_t count = args.ptrs != nullptr ? args.ptrs->size() : 0;
      NSMutableArray<UIBarButtonItem*>* items = [NSMutableArray array];
      for (size_t i = 1; i < count; i++) {
        id item = args.object(i);
        if (![item isKindOfClass:UIBarButtonItem.class]) {
          *error = "setItems needs an array of UIBarButtonItem";
          return true;
        }
        [items addObject:item];
      }
      [(UIToolbar*)object setItems:items animated:animated];
      return true;
    }
    return false;
  }
  if ([object isKindOfClass:UISearchBar.class]) {
    UISearchBar* bar = (UISearchBar*)object;
    if ([sel isEqualToString:@"setShowsCancelButton:animated:"]) {
      *out = "null";
      BOOL shows = NACRE_BOOL(args.value(0), @"showsCancelButton");
      BOOL animated = NACRE_BOOL(args.value(1), @"animated");
      [bar setShowsCancelButton:shows animated:animated];
      return true;
    }
    if ([sel isEqualToString:@"setShowsScopeBar:animated:"]) {
      *out = "null";
      BOOL shows = NACRE_BOOL(args.value(0), @"showsScopeBar");
      BOOL animated = NACRE_BOOL(args.value(1), @"animated");
      [bar setShowsScopeBar:shows animated:animated];
      return true;
    }
    return false;
  }
  return false;
}

}  // namespace nacre_bridge

// ---- Registration ----
@interface NacreBarsDomain : NSObject
@end
@implementation NacreBarsDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "bars";
  d.classes = {UIToolbar.class, UISearchBar.class};
  d.read = nacre_bridge::ReadBarsProperty;
  d.write = nacre_bridge::WriteBarsProperty;
  d.readObject = nacre_bridge::ReadBarsObjectProperty;
  d.writeObject = nacre_bridge::WriteBarsObjectProperty;
  d.readObjectArray = nacre_bridge::ReadBarsObjectArray;
  d.writeObjectArray = nacre_bridge::WriteBarsObjectArray;
  d.call = nacre_bridge::BarsCallMethod;
  d.construct = nacre_bridge::BarsConstruct;
  d.subscribe = nacre_bridge::BarsSetSubscription;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
