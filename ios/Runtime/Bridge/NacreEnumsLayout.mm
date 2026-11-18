// Auto Layout, anchors, priorities, UIStackView
//
// String <-> number mappings.
//
// The name <-> number mapping can only live in the native layer: the numbers change with the ABI
// (NSTextAlignment's Center is 1 on iOS and 2 on macOS), so mapping by index in JS breaks on
// another platform.
// The macros are in NacreBridge.h, so each capability domain can be its own file.
#import "NacreBridge.h"

namespace nacre_bridge {

// ---- Auto Layout ----
//
// A constraint is item1.attr1 <relation> multiplier × item2.attr2 + constant.
// The relation has only three values and JS does not write it on its own: it is encoded in the
// method name (constraintEqualTo...). Human-readable names are only needed when reading
// constraint.relation.
NACRE_ENUM_MAP(LayoutRelation, NSLayoutRelation,
               @"lessThanOrEqual": @(NSLayoutRelationLessThanOrEqual),
               @"equal": @(NSLayoutRelationEqual),
               @"greaterThanOrEqual": @(NSLayoutRelationGreaterThanOrEqual))

// What each end of the constraint constrains. JS does not use it to build constraints (anchors
// cover every combination); it is only used when reading firstAttribute / secondAttribute.
NACRE_ENUM_MAP(LayoutAttribute, NSLayoutAttribute,
               @"left": @(NSLayoutAttributeLeft),
               @"right": @(NSLayoutAttributeRight),
               @"top": @(NSLayoutAttributeTop),
               @"bottom": @(NSLayoutAttributeBottom),
               @"leading": @(NSLayoutAttributeLeading),
               @"trailing": @(NSLayoutAttributeTrailing),
               @"width": @(NSLayoutAttributeWidth),
               @"height": @(NSLayoutAttributeHeight),
               @"centerX": @(NSLayoutAttributeCenterX),
               @"centerY": @(NSLayoutAttributeCenterY),
               @"lastBaseline": @(NSLayoutAttributeLastBaseline),
               @"firstBaseline": @(NSLayoutAttributeFirstBaseline),
               @"leftMargin": @(NSLayoutAttributeLeftMargin),
               @"rightMargin": @(NSLayoutAttributeRightMargin),
               @"topMargin": @(NSLayoutAttributeTopMargin),
               @"bottomMargin": @(NSLayoutAttributeBottomMargin),
               @"leadingMargin": @(NSLayoutAttributeLeadingMargin),
               @"trailingMargin": @(NSLayoutAttributeTrailingMargin),
               @"centerXWithinMargins": @(NSLayoutAttributeCenterXWithinMargins),
               @"centerYWithinMargins": @(NSLayoutAttributeCenterYWithinMargins),
               @"notAnAttribute": @(NSLayoutAttributeNotAnAttribute))

NACRE_ENUM_MAP(StackDistribution, UIStackViewDistribution,
               @"fill": @(UIStackViewDistributionFill),
               @"fillEqually": @(UIStackViewDistributionFillEqually),
               @"fillProportionally": @(UIStackViewDistributionFillProportionally),
               @"equalSpacing": @(UIStackViewDistributionEqualSpacing),
               @"equalCentering": @(UIStackViewDistributionEqualCentering))

// UIStackViewAlignment is the first enum where one value has two names. The header says:
//   UIStackViewAlignmentTop    = UIStackViewAlignmentLeading    (both 1)
//   UIStackViewAlignmentBottom = UIStackViewAlignmentTrailing   (both 5)
// The aliases are a real capability (writing .top as in Apple's documentation must be accepted),
// but a read must give one definite answer and cannot depend on dictionary iteration order. So an
// ordered array is used: primary name first, alias after, and NameFor takes the first match. The
// primary names are the leading / trailing side, because the header says Top = Leading: the latter
// is the declaration, the former the alias.
static NSArray<NSArray*>* StackAlignmentPairs(void) {
  static NSArray<NSArray*>* pairs;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    pairs = @[
      @[ @"fill", @(UIStackViewAlignmentFill) ],
      @[ @"leading", @(UIStackViewAlignmentLeading) ],
      @[ @"firstBaseline", @(UIStackViewAlignmentFirstBaseline) ],
      @[ @"center", @(UIStackViewAlignmentCenter) ],
      @[ @"trailing", @(UIStackViewAlignmentTrailing) ],
      @[ @"lastBaseline", @(UIStackViewAlignmentLastBaseline) ],
      // The following are aliases: can be written, never read back
      @[ @"top", @(UIStackViewAlignmentTop) ],
      @[ @"bottom", @(UIStackViewAlignmentBottom) ],
    ];
  });
  return pairs;
}

BOOL StackAlignmentFromName(NSString* name, UIStackViewAlignment* out) {
  if (![name isKindOfClass:NSString.class]) return NO;
  for (NSArray* pair in StackAlignmentPairs()) {
    if ([pair[0] isEqualToString:name]) {
      *out = (UIStackViewAlignment)[pair[1] integerValue];
      return YES;
    }
  }
  return NO;
}

NSString* NameForStackAlignment(UIStackViewAlignment value) {
  for (NSArray* pair in StackAlignmentPairs()) {
    if ([pair[1] integerValue] == (NSInteger)value) return pair[0];
  }
  return nil;
}

NSString* NamesForStackAlignment(void) {
  NSMutableArray<NSString*>* names = [NSMutableArray array];
  for (NSArray* pair in StackAlignmentPairs()) [names addObject:pair[0]];
  return [names componentsJoinedByString:@" / "];
}

// spacing's sentinel values <-> JS strings. Comparing floats with == is correct here: the two
// values are tokens stored in the property as is and take part in no arithmetic, and UIKit compares
// them the same way.
BOOL StackSpacingFromValue(id value, CGFloat* out, BOOL allowDefault) {
  if ([value isKindOfClass:NSString.class]) {
    if ([value isEqualToString:@"system"]) {
      *out = UIStackViewSpacingUseSystem;
      return YES;
    }
    if (allowDefault && [value isEqualToString:@"default"]) {
      *out = UIStackViewSpacingUseDefault;
      return YES;
    }
    return NO;
  }
  if (![value isKindOfClass:NSNumber.class]) return NO;
  *out = SafeNumber(value);
  return YES;
}

id ValueForStackSpacing(CGFloat spacing) {
  if (spacing == UIStackViewSpacingUseSystem) return @"system";
  if (spacing == UIStackViewSpacingUseDefault) return @"default";
  return @(spacing);
}

NSString* NamesForStackSpacing(BOOL allowDefault) {
  return allowDefault ? @"a number / \"system\" / \"default\""
                      : @"a number / \"system\"";
}

NACRE_ENUM_MAP(LayoutConstraintAxis, UILayoutConstraintAxis,
               @"horizontal": @(UILayoutConstraintAxisHorizontal),
               @"vertical": @(UILayoutConstraintAxisVertical))

// UILayoutPriority is a float, not an enum, with only seven named values; the values in between
// (749, 1) have no names. So **writing accepts a string or a number, reading always returns a
// number**: a value with no name would otherwise need a made-up string.
static NSDictionary<NSString*, NSNumber*>* LayoutPriorityTable(void) {
  static NSDictionary<NSString*, NSNumber*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    table = @{
      @"required": @(UILayoutPriorityRequired),
      @"defaultHigh": @(UILayoutPriorityDefaultHigh),
      @"dragThatCanResizeScene": @(UILayoutPriorityDragThatCanResizeScene),
      @"sceneSizeStayPut": @(UILayoutPrioritySceneSizeStayPut),
      @"dragThatCannotResizeScene": @(UILayoutPriorityDragThatCannotResizeScene),
      @"defaultLow": @(UILayoutPriorityDefaultLow),
      @"fittingSizeLevel": @(UILayoutPriorityFittingSizeLevel),
    };
  });
  return table;
}

BOOL LayoutPriorityFromValue(id value, UILayoutPriority* out) {
  if ([value isKindOfClass:NSNumber.class]) {
    *out = SafeNumber(value);
    return YES;
  }
  if (![value isKindOfClass:NSString.class]) return NO;
  NSNumber* v = LayoutPriorityTable()[value];
  if (v == nil) return NO;
  *out = v.floatValue;
  return YES;
}

NSString* NamesForLayoutPriority(void) {
  return [JoinEnumNames(LayoutPriorityTable())
      stringByAppendingString:@", or a number between 0 and 1000"];
}

// Anchors come in three kinds that cannot be connected to each other: connecting topAnchor to
// leadingAnchor makes native throw NSInvalidArgumentException. The class name is both the JS
// wrapper class and the basis for type checking.
const char* AnchorClassName(NSLayoutAnchor* anchor) {
  if ([anchor isKindOfClass:NSLayoutDimension.class]) return "NSLayoutDimension";
  if ([anchor isKindOfClass:NSLayoutXAxisAnchor.class]) return "NSLayoutXAxisAnchor";
  if ([anchor isKindOfClass:NSLayoutYAxisAnchor.class]) return "NSLayoutYAxisAnchor";
  return "NSLayoutAnchor";
}

// UIView has 12 anchors, UILayoutGuide has 10 (no baselines: a guide has no text). The two share no
// protocol, so they are written separately.
nacre::NativeObjectRef AnchorNamed(id owner, const std::string& name) {
  NSLayoutAnchor* a = nil;
  if ([owner isKindOfClass:UIView.class]) {
    UIView* v = (UIView*)owner;
    if (name == "leadingAnchor") a = v.leadingAnchor;
    else if (name == "trailingAnchor") a = v.trailingAnchor;
    else if (name == "leftAnchor") a = v.leftAnchor;
    else if (name == "rightAnchor") a = v.rightAnchor;
    else if (name == "topAnchor") a = v.topAnchor;
    else if (name == "bottomAnchor") a = v.bottomAnchor;
    else if (name == "widthAnchor") a = v.widthAnchor;
    else if (name == "heightAnchor") a = v.heightAnchor;
    else if (name == "centerXAnchor") a = v.centerXAnchor;
    else if (name == "centerYAnchor") a = v.centerYAnchor;
    else if (name == "firstBaselineAnchor") a = v.firstBaselineAnchor;
    else if (name == "lastBaselineAnchor") a = v.lastBaselineAnchor;
  } else if ([owner isKindOfClass:UILayoutGuide.class]) {
    UILayoutGuide* g = (UILayoutGuide*)owner;
    if (name == "leadingAnchor") a = g.leadingAnchor;
    else if (name == "trailingAnchor") a = g.trailingAnchor;
    else if (name == "leftAnchor") a = g.leftAnchor;
    else if (name == "rightAnchor") a = g.rightAnchor;
    else if (name == "topAnchor") a = g.topAnchor;
    else if (name == "bottomAnchor") a = g.bottomAnchor;
    else if (name == "widthAnchor") a = g.widthAnchor;
    else if (name == "heightAnchor") a = g.heightAnchor;
    else if (name == "centerXAnchor") a = g.centerXAnchor;
    else if (name == "centerYAnchor") a = g.centerYAnchor;
  }
  if (a == nil) return {};
  return {NacreKeep(a), AnchorClassName(a)};
}

}  // namespace nacre_bridge
