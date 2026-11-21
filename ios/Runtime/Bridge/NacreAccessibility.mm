// One domain: accessibility. The group of properties the screen reader (VoiceOver) reads to the
// user, attached to UIView.
//
// In UIKit they are NSObject's informal protocol UIAccessibility (every object has them), plus
// accessibilityIdentifier from UIAccessibilityIdentification. Only views on screen can be reached
// by the screen reader, so the JS side attaches them only to UIView, and classes here lists only
// UIView.
//
//   isAccessibilityElement            the screen reader treats it as an element it can stop on
//   accessibilityLabel / Hint / Value what to read: what it is, how to operate it, its current value
//   accessibilityIdentifier           for UI automation tests to find elements; not read aloud
//   accessibilityTraits               what kind of thing it is (button, header, selected…), a bitmask
//   accessibilityElementsHidden       hides all subviews from the screen reader
//   accessibilityViewIsModal          the screen reader stays inside it (overlays)
//   shouldGroupAccessibilityChildren  subviews are read grouped by it
//
// All of these are values only we change, so there is no change notification to provide (a
// UILabel's label defaults to its text, computed by the getter, so it is current when read).
//
// Traits (accessibilityTraits) need care in one place: system controls may carry private bits not
// in the header. On write, replace only the known bits and leave unknown ones as they are; on read,
// report only the known ones.
#import "NacreBridge.h"

namespace nacre_bridge {

// Names are the constants without the UIAccessibilityTrait prefix, with a lowercase first letter.
// These are extern constants in the header, not enum literals, and the table is built on first use,
// so they can be written directly
NACRE_MASK_MAP(AccessibilityTraits, UIAccessibilityTraits,
               @"button": @(UIAccessibilityTraitButton),
               @"link": @(UIAccessibilityTraitLink),
               @"header": @(UIAccessibilityTraitHeader),
               @"searchField": @(UIAccessibilityTraitSearchField),
               @"image": @(UIAccessibilityTraitImage),
               @"selected": @(UIAccessibilityTraitSelected),
               @"playsSound": @(UIAccessibilityTraitPlaysSound),
               @"keyboardKey": @(UIAccessibilityTraitKeyboardKey),
               @"staticText": @(UIAccessibilityTraitStaticText),
               @"summaryElement": @(UIAccessibilityTraitSummaryElement),
               @"notEnabled": @(UIAccessibilityTraitNotEnabled),
               @"updatesFrequently": @(UIAccessibilityTraitUpdatesFrequently),
               @"startsMediaSession": @(UIAccessibilityTraitStartsMediaSession),
               @"adjustable": @(UIAccessibilityTraitAdjustable),
               @"allowsDirectInteraction": @(UIAccessibilityTraitAllowsDirectInteraction),
               @"causesPageTurn": @(UIAccessibilityTraitCausesPageTurn),
               @"tabBar": @(UIAccessibilityTraitTabBar),
               @"toggleButton": @(UIAccessibilityTraitToggleButton),
               @"supportsZoom": @(UIAccessibilityTraitSupportsZoom))

// The union of all bits in the table: used on write to clear the known bits
static UIAccessibilityTraits KnownAccessibilityTraits(void) {
  UIAccessibilityTraits all = 0;
  for (NSNumber* bit in AccessibilityTraitsTable().allValues) all |= bit.unsignedLongLongValue;
  return all;
}

// A nullable string: the JS side has already converted with String(), and both null and undefined
// become nil
static bool AccessibilityText(id value, NSString* what, NSString** out, std::string* error) {
  if ([value isKindOfClass:NSString.class]) { *out = value; return true; }
  if (value == nil || value == NSNull.null) { *out = nil; return true; }
  *error = [NSString stringWithFormat:@"%@ must be a string or null", what].UTF8String;
  return false;
}

static id ReadAccessibilityProperty(id object, NSString* key) {
  if (![object isKindOfClass:UIView.class]) return nil;
  UIView* view = (UIView*)object;
  if ([key isEqualToString:@"isAccessibilityElement"]) return @(view.isAccessibilityElement);
  if ([key isEqualToString:@"accessibilityLabel"]) return view.accessibilityLabel ?: NSNull.null;
  if ([key isEqualToString:@"accessibilityHint"]) return view.accessibilityHint ?: NSNull.null;
  if ([key isEqualToString:@"accessibilityValue"]) return view.accessibilityValue ?: NSNull.null;
  if ([key isEqualToString:@"accessibilityIdentifier"]) {
    return view.accessibilityIdentifier ?: NSNull.null;
  }
  if ([key isEqualToString:@"accessibilityTraits"]) {
    return NamesInAccessibilityTraits(view.accessibilityTraits);
  }
  if ([key isEqualToString:@"accessibilityElementsHidden"]) {
    return @(view.accessibilityElementsHidden);
  }
  if ([key isEqualToString:@"accessibilityViewIsModal"]) return @(view.accessibilityViewIsModal);
  if ([key isEqualToString:@"shouldGroupAccessibilityChildren"]) {
    return @(view.shouldGroupAccessibilityChildren);
  }
  return nil;
}

static BOOL WriteAccessibilityProperty(id object, NSString* key, id value, std::string* error) {
  if (![object isKindOfClass:UIView.class]) return NO;
  UIView* view = (UIView*)object;
  NSString* text = nil;
  if ([key isEqualToString:@"isAccessibilityElement"]) {
    view.isAccessibilityElement = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"accessibilityLabel"]) {
    if (AccessibilityText(value, key, &text, error)) view.accessibilityLabel = text;
    return YES;
  }
  if ([key isEqualToString:@"accessibilityHint"]) {
    if (AccessibilityText(value, key, &text, error)) view.accessibilityHint = text;
    return YES;
  }
  if ([key isEqualToString:@"accessibilityValue"]) {
    if (AccessibilityText(value, key, &text, error)) view.accessibilityValue = text;
    return YES;
  }
  if ([key isEqualToString:@"accessibilityIdentifier"]) {
    if (AccessibilityText(value, key, &text, error)) view.accessibilityIdentifier = text;
    return YES;
  }
  if ([key isEqualToString:@"accessibilityTraits"]) {
    UIAccessibilityTraits traits = 0;
    id bad = nil;
    if (!AccessibilityTraitsFromNames(value, &traits, &bad)) {
      // An unknown name: on a property it is a warning and the whole assignment doesn't take effect
      // (EnumError makes the entry point turn it into a warning). Not-an-array already threw on the JS
      // side; reaching here is only a fallback
      *error = bad != nil ? EnumError(key, bad, NamesForAccessibilityTraits())
                          : "accessibilityTraits must be an array of trait names";
      return YES;
    }
    view.accessibilityTraits = (view.accessibilityTraits & ~KnownAccessibilityTraits()) | traits;
    return YES;
  }
  if ([key isEqualToString:@"accessibilityElementsHidden"]) {
    view.accessibilityElementsHidden = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"accessibilityViewIsModal"]) {
    view.accessibilityViewIsModal = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"shouldGroupAccessibilityChildren"]) {
    view.shouldGroupAccessibilityChildren = NACRE_BOOL(value, key);
    return YES;
  }
  return NO;
}

}  // namespace nacre_bridge

@interface NacreAccessibilityDomain : NSObject
@end
@implementation NacreAccessibilityDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "accessibility";
  d.classes = {UIView.class};
  d.read = nacre_bridge::ReadAccessibilityProperty;
  d.write = nacre_bridge::WriteAccessibilityProperty;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
