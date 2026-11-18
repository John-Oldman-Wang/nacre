// JS-side strings <-> ObjC numbers. Also font weights, text styles and layout priorities, which are
// not enums in ObjC but are strings on the JS side all the same.
// The Auto Layout anchor helpers live here too: anchor class names are another "name <-> type"
// mapping.

#import "NacreBridge.h"

#import <os/log.h>

namespace nacre_bridge {

NSString* JoinEnumNames(NSDictionary<NSString*, NSNumber*>* table) {
  NSArray<NSString*>* keys =
      [table.allKeys sortedArrayUsingComparator:^NSComparisonResult(NSString* a,
                                                                    NSString* b) {
        return [table[a] compare:table[b]];
      }];
  return [keys componentsJoinedByString:@" / "];
}

// The message JS gets for an unknown enum name. Kept in line with the wording of JS-side property
// writes.
static bool gSawUnknownEnumValue = false;
void NacreClearUnknownEnumValue(void) { gSawUnknownEnumValue = false; }
bool NacreSawUnknownEnumValue(void) { return gSawUnknownEnumValue; }

std::string EnumError(NSString* what, id given, NSString* choices) {
  gSawUnknownEnumValue = true;
  NSString* shown = [given isKindOfClass:NSString.class]
                        ? [NSString stringWithFormat:@"\"%@\"", given]
                        : (given == nil ? @"undefined" : [given description]);
  return [NSString stringWithFormat:@"%@ has no value %@; expected one of: %@", what, shown, choices]
      .UTF8String;
}

NACRE_ENUM_MAP(TextAlignment, NSTextAlignment,
               @"left": @(NSTextAlignmentLeft),
               @"center": @(NSTextAlignmentCenter),
               @"right": @(NSTextAlignmentRight),
               @"justified": @(NSTextAlignmentJustified),
               @"natural": @(NSTextAlignmentNatural))

NACRE_ENUM_MAP(LineBreakMode, NSLineBreakMode,
               @"byWordWrapping": @(NSLineBreakByWordWrapping),
               @"byCharWrapping": @(NSLineBreakByCharWrapping),
               @"byClipping": @(NSLineBreakByClipping),
               @"byTruncatingHead": @(NSLineBreakByTruncatingHead),
               @"byTruncatingTail": @(NSLineBreakByTruncatingTail),
               @"byTruncatingMiddle": @(NSLineBreakByTruncatingMiddle))

NACRE_ENUM_MAP(ContentMode, UIViewContentMode,
               @"scaleToFill": @(UIViewContentModeScaleToFill),
               @"scaleAspectFit": @(UIViewContentModeScaleAspectFit),
               @"scaleAspectFill": @(UIViewContentModeScaleAspectFill),
               @"redraw": @(UIViewContentModeRedraw),
               @"center": @(UIViewContentModeCenter),
               @"top": @(UIViewContentModeTop),
               @"bottom": @(UIViewContentModeBottom),
               @"left": @(UIViewContentModeLeft),
               @"right": @(UIViewContentModeRight),
               @"topLeft": @(UIViewContentModeTopLeft),
               @"topRight": @(UIViewContentModeTopRight),
               @"bottomLeft": @(UIViewContentModeBottomLeft),
               @"bottomRight": @(UIViewContentModeBottomRight))

NACRE_ENUM_MAP(BaselineAdjustment, UIBaselineAdjustment,
               @"alignBaselines": @(UIBaselineAdjustmentAlignBaselines),
               @"alignCenters": @(UIBaselineAdjustmentAlignCenters),
               @"none": @(UIBaselineAdjustmentNone))

// Image orientation. Photos from the camera are often "stored sideways, turned upright by this
// flag", so size and orientation must be read together: size already reflects the orientation.
NACRE_ENUM_MAP(ImageOrientation, UIImageOrientation,
               @"up": @(UIImageOrientationUp),
               @"down": @(UIImageOrientationDown),
               @"left": @(UIImageOrientationLeft),
               @"right": @(UIImageOrientationRight),
               @"upMirrored": @(UIImageOrientationUpMirrored),
               @"downMirrored": @(UIImageOrientationDownMirrored),
               @"leftMirrored": @(UIImageOrientationLeftMirrored),
               @"rightMirrored": @(UIImageOrientationRightMirrored))

// Template images: ignore the image's own colors and tint the whole image with tintColor. SF
// Symbols use this by default.
NACRE_ENUM_MAP(ImageRenderingMode, UIImageRenderingMode,
               @"automatic": @(UIImageRenderingModeAutomatic),
               @"alwaysOriginal": @(UIImageRenderingModeAlwaysOriginal),
               @"alwaysTemplate": @(UIImageRenderingModeAlwaysTemplate))

// How the middle of a nine-slice image is filled. Note that this enum's values **change with the
// ABI** (TARGET_ABI_USES_IOS_VALUES: Tile=0 on iOS, Stretch=0 elsewhere), which shows once more
// that the name <-> number mapping can only live in the native layer.
NACRE_ENUM_MAP(ImageResizingMode, UIImageResizingMode,
               @"tile": @(UIImageResizingModeTile),
               @"stretch": @(UIImageResizingModeStretch))

// Font weights and text styles are not enums but CGFloat / NSString constants; JS uses strings for
// them all the same, so they are kept together.
// Weight values are CGFloat, not integers, so the macro above cannot be used, but the rules are the
// same: return NO when not found, and the list of valid values and the lookup use the same data.
static NSDictionary<NSString*, NSNumber*>* FontWeightTable(void) {
  static NSDictionary<NSString*, NSNumber*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    table = @{
      @"ultraLight": @(UIFontWeightUltraLight), @"thin": @(UIFontWeightThin),
      @"light": @(UIFontWeightLight), @"regular": @(UIFontWeightRegular),
      @"medium": @(UIFontWeightMedium), @"semibold": @(UIFontWeightSemibold),
      @"bold": @(UIFontWeightBold), @"heavy": @(UIFontWeightHeavy),
      @"black": @(UIFontWeightBlack),
    };
  });
  return table;
}

BOOL FontWeightFromName(NSString* name, UIFontWeight* out) {
  if (![name isKindOfClass:NSString.class]) return NO;
  NSNumber* v = FontWeightTable()[name];
  if (v == nil) return NO;
  *out = v.doubleValue;
  return YES;
}

NSString* NamesForFontWeight(void) { return JoinEnumNames(FontWeightTable()); }

// Text style values are NSString constants with no numeric order, yet the valid values listed in
// error messages need a stable order, so an ordered array of "name, constant" is used here instead
// of a dictionary literal.
// Both lookup and the list of names derive from this one copy; two copies of the data would drift
// sooner or later.
// Ordered from the largest font size to the smallest, the same as Apple's documentation.
static NSArray<NSArray*>* TextStylePairs(void) {
  static NSArray<NSArray*>* pairs;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    pairs = @[
      @[ @"largeTitle", UIFontTextStyleLargeTitle ],
      @[ @"title1", UIFontTextStyleTitle1 ],
      @[ @"title2", UIFontTextStyleTitle2 ],
      @[ @"title3", UIFontTextStyleTitle3 ],
      @[ @"headline", UIFontTextStyleHeadline ],
      @[ @"subheadline", UIFontTextStyleSubheadline ],
      @[ @"body", UIFontTextStyleBody ],
      @[ @"callout", UIFontTextStyleCallout ],
      @[ @"footnote", UIFontTextStyleFootnote ],
      @[ @"caption1", UIFontTextStyleCaption1 ],
      @[ @"caption2", UIFontTextStyleCaption2 ],
    ];
  });
  return pairs;
}

UIFontTextStyle TextStyleFromName(NSString* name) {
  if (![name isKindOfClass:NSString.class]) return nil;
  for (NSArray* pair in TextStylePairs()) {
    if ([pair[0] isEqualToString:name]) return pair[1];
  }
  return nil;
}

NSString* NamesForTextStyle(void) {
  NSMutableArray<NSString*>* names = [NSMutableArray array];
  for (NSArray* pair in TextStylePairs()) [names addObject:pair[0]];
  return [names componentsJoinedByString:@" / "];
}

// Property dispatch table. Adding a property only takes one line here, without touching the C++
// bridge.
// This hand-written approach holds up for scene / window and a few other classes; at the UIView
// level (hundreds of properties) it has to be replaced with a general capability-exposure approach.

}  // namespace nacre_bridge
