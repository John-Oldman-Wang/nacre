// UIScrollView: indicators, deceleration rate, event names
//
// String <-> number mappings.
//
// The name <-> number mapping can only live in the native layer: the numbers change with the ABI
// (NSTextAlignment's Center is 1 on iOS and 2 on macOS), so mapping by index in JS breaks on
// another platform.
// The macros are in NacreBridge.h, so each capability domain can be its own file.
#import "NacreBridge.h"

namespace nacre_bridge {

NACRE_ENUM_MAP(IndicatorStyle, UIScrollViewIndicatorStyle,
               @"default": @(UIScrollViewIndicatorStyleDefault),
               @"black": @(UIScrollViewIndicatorStyleBlack),
               @"white": @(UIScrollViewIndicatorStyleWhite))

NACRE_ENUM_MAP(ContentInsetAdjustmentBehavior,
               UIScrollViewContentInsetAdjustmentBehavior,
               @"automatic": @(UIScrollViewContentInsetAdjustmentAutomatic),
               @"scrollableAxes": @(UIScrollViewContentInsetAdjustmentScrollableAxes),
               @"never": @(UIScrollViewContentInsetAdjustmentNever),
               @"always": @(UIScrollViewContentInsetAdjustmentAlways))

// How the keyboard is dismissed while dragging. It is a UIScrollView property, so the table lives
// in the scroll domain; subclasses such as UITextView and UICollectionView get it through
// inheritance. The internal header has no declaration for it; the file that uses it
// (NacrePropsScroll.mm) writes its own NACRE_ENUM_DECL line
NACRE_ENUM_MAP(KeyboardDismissMode, UIScrollViewKeyboardDismissMode,
               @"none": @(UIScrollViewKeyboardDismissModeNone),
               @"onDrag": @(UIScrollViewKeyboardDismissModeOnDrag),
               @"interactive": @(UIScrollViewKeyboardDismissModeInteractive),
               @"onDragWithAccessory": @(UIScrollViewKeyboardDismissModeOnDragWithAccessory),
               @"interactiveWithAccessory":
                   @(UIScrollViewKeyboardDismissModeInteractiveWithAccessory))

// decelerationRate: same approach as spacing, named constants go through strings. The difference is
// that these two values are not sentinels but real rates, so reads give the name when one matches,
// and the number otherwise.
static NSArray<NSArray*>* DecelerationRatePairs(void) {
  static NSArray<NSArray*>* pairs;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    pairs = @[
      @[ @"normal", @(UIScrollViewDecelerationRateNormal) ],
      @[ @"fast", @(UIScrollViewDecelerationRateFast) ],
    ];
  });
  return pairs;
}

BOOL DecelerationRateFromValue(id value, CGFloat* out) {
  if ([value isKindOfClass:NSString.class]) {
    for (NSArray* pair in DecelerationRatePairs()) {
      if ([pair[0] isEqualToString:value]) {
        *out = [pair[1] doubleValue];
        return YES;
      }
    }
    return NO;
  }
  if (![value isKindOfClass:NSNumber.class]) return NO;
  *out = SafeNumber(value);
  return YES;
}

id ValueForDecelerationRate(CGFloat rate) {
  for (NSArray* pair in DecelerationRatePairs()) {
    if ([pair[1] doubleValue] == rate) return pair[0];
  }
  return @(rate);
}

NSString* NamesForDecelerationRate(void) {
  NSMutableArray<NSString*>* names = [NSMutableArray array];
  for (NSArray* pair in DecelerationRatePairs()) {
    [names addObject:[NSString stringWithFormat:@"\"%@\"", pair[0]]];
  }
  return [@"a number / " stringByAppendingString:
             [names componentsJoinedByString:@" / "]];
}

// UIScrollView's event names. The pure-notification kind, one per delegate method:
//   scroll                     ← scrollViewDidScroll:
//   dragbegin / dragend        ← scrollViewWillBeginDragging: / DidEndDragging:
//   deceleratebegin / end      ← WillBeginDecelerating: / DidEndDecelerating:
//   scrollanimationend         ← scrollViewDidEndScrollingAnimation:
//   scrolltotop                ← scrollViewDidScrollToTop:
//   adjustedcontentinsetchange ← scrollViewDidChangeAdjustedContentInset:
static NSArray<NSString*>* ScrollEventNamesList(void) {
  static NSArray<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    names = @[ @"scroll", @"dragbegin", @"beforedragend", @"dragend", @"deceleratebegin",
               @"decelerateend", @"scrollanimationend", @"scrolltotop",
               @"adjustedcontentinsetchange" ];
  });
  return names;
}

BOOL IsScrollEventName(NSString* name) {
  return [name isKindOfClass:NSString.class] &&
         [ScrollEventNamesList() containsObject:name];
}

NSString* NamesForScrollEvent(void) {
  return [ScrollEventNamesList() componentsJoinedByString:@" / "];
}

}  // namespace nacre_bridge
