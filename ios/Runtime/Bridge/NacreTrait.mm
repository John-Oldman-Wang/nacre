// Trait collection: whether the current environment is dark or light, the screen scale, the text
// size.
//
// All of this domain's branches on every channel are in this one file: reading UITraitCollection,
// forcing dark or light (overrideUserInterfaceStyle), subscribing to change notifications.

#import <UIKit/UIKit.h>
#import <objc/runtime.h>

#include "NacreBridge.h"

// Trampoline for change notifications. From iOS 17 the registration is target-action, the same as
// control events, so neither a synchronous callback nor overriding traitCollectionDidChange: (now
// deprecated) is needed. The action can take two arguments: whose traits changed, and what they
// were before.
@interface NacreTraitTarget : NSObject
@property(nonatomic, copy) NacreTraitEmit emit;
@property(nonatomic, strong) id<UITraitChangeRegistration> registration;
@end

@implementation NacreTraitTarget

- (void)traitsChanged:(id<UITraitEnvironment>)environment
             previous:(UITraitCollection*)previous {
  if (self.emit) self.emit(environment, previous);
}

@end

namespace nacre_bridge {

NACRE_ENUM_MAP(UserInterfaceStyle, UIUserInterfaceStyle,
               @"unspecified": @(UIUserInterfaceStyleUnspecified),
               @"light": @(UIUserInterfaceStyleLight),
               @"dark": @(UIUserInterfaceStyleDark))

NACRE_ENUM_MAP(UserInterfaceSizeClass, UIUserInterfaceSizeClass,
               @"unspecified": @(UIUserInterfaceSizeClassUnspecified),
               @"compact": @(UIUserInterfaceSizeClassCompact),
               @"regular": @(UIUserInterfaceSizeClassRegular))

NACRE_ENUM_MAP(AccessibilityContrast, UIAccessibilityContrast,
               @"unspecified": @(UIAccessibilityContrastUnspecified),
               @"normal": @(UIAccessibilityContrastNormal),
               @"high": @(UIAccessibilityContrastHigh))

NACRE_ENUM_MAP(TraitLayoutDirection, UITraitEnvironmentLayoutDirection,
               @"unspecified": @(UITraitEnvironmentLayoutDirectionUnspecified),
               @"leftToRight": @(UITraitEnvironmentLayoutDirectionLeftToRight),
               @"rightToLeft": @(UITraitEnvironmentLayoutDirectionRightToLeft))

// Text size categories. Natively they are string constants, not an integer enum, so NACRE_ENUM_MAP
// cannot be used and a table is listed by hand. Read-only, so only the "constant -> name" direction
// exists
static NSArray<NSArray*>* ContentSizeCategoryPairs(void) {
  static NSArray<NSArray*>* pairs;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    pairs = @[
      @[ @"unspecified", UIContentSizeCategoryUnspecified ],
      @[ @"extraSmall", UIContentSizeCategoryExtraSmall ],
      @[ @"small", UIContentSizeCategorySmall ],
      @[ @"medium", UIContentSizeCategoryMedium ],
      @[ @"large", UIContentSizeCategoryLarge ],
      @[ @"extraLarge", UIContentSizeCategoryExtraLarge ],
      @[ @"extraExtraLarge", UIContentSizeCategoryExtraExtraLarge ],
      @[ @"extraExtraExtraLarge", UIContentSizeCategoryExtraExtraExtraLarge ],
      @[ @"accessibilityMedium", UIContentSizeCategoryAccessibilityMedium ],
      @[ @"accessibilityLarge", UIContentSizeCategoryAccessibilityLarge ],
      @[ @"accessibilityExtraLarge", UIContentSizeCategoryAccessibilityExtraLarge ],
      @[ @"accessibilityExtraExtraLarge", UIContentSizeCategoryAccessibilityExtraExtraLarge ],
      @[ @"accessibilityExtraExtraExtraLarge",
         UIContentSizeCategoryAccessibilityExtraExtraExtraLarge ],
    ];
  });
  return pairs;
}

static NSString* NameForContentSizeCategory(UIContentSizeCategory category) {
  for (NSArray* pair in ContentSizeCategoryPairs()) {
    if ([pair[1] isEqualToString:category]) return pair[0];
  }
  return @"unspecified";
}

// These three kinds of object have trait collections and can register for change notifications
static BOOL HasTraits(id object) {
  return [object isKindOfClass:UIView.class] ||
         [object isKindOfClass:UIViewController.class] ||
         [object isKindOfClass:UIWindowScene.class];
}

bool TraitObservable(id object) { return HasTraits(object); }

id ReadTraitProperty(id object, NSString* key) {
  if ([object isKindOfClass:UITraitCollection.class]) {
    UITraitCollection* traits = (UITraitCollection*)object;
    if ([key isEqualToString:@"userInterfaceStyle"]) {
      return NameForUserInterfaceStyle(traits.userInterfaceStyle);
    }
    if ([key isEqualToString:@"displayScale"]) return @(traits.displayScale);
    if ([key isEqualToString:@"preferredContentSizeCategory"]) {
      return NameForContentSizeCategory(traits.preferredContentSizeCategory);
    }
    if ([key isEqualToString:@"horizontalSizeClass"]) {
      return NameForUserInterfaceSizeClass(traits.horizontalSizeClass);
    }
    if ([key isEqualToString:@"verticalSizeClass"]) {
      return NameForUserInterfaceSizeClass(traits.verticalSizeClass);
    }
    if ([key isEqualToString:@"accessibilityContrast"]) {
      return NameForAccessibilityContrast(traits.accessibilityContrast);
    }
    if ([key isEqualToString:@"layoutDirection"]) {
      return NameForTraitLayoutDirection(traits.layoutDirection);
    }
    return nil;
  }
  if ([key isEqualToString:@"overrideUserInterfaceStyle"]) {
    if ([object isKindOfClass:UIView.class]) {
      return NameForUserInterfaceStyle(((UIView*)object).overrideUserInterfaceStyle);
    }
    if ([object isKindOfClass:UIViewController.class]) {
      return NameForUserInterfaceStyle(
          ((UIViewController*)object).overrideUserInterfaceStyle);
    }
  }
  return nil;
}

BOOL WriteTraitProperty(id object, NSString* key, id value, std::string* error) {
  if (![key isEqualToString:@"overrideUserInterfaceStyle"]) return NO;
  const BOOL isView = [object isKindOfClass:UIView.class];
  if (!isView && ![object isKindOfClass:UIViewController.class]) return NO;
  UIUserInterfaceStyle style;
  if (!UserInterfaceStyleFromName(value, &style)) {
    *error = EnumError(@"overrideUserInterfaceStyle", value, NamesForUserInterfaceStyle());
    return YES;
  }
  if (isView) ((UIView*)object).overrideUserInterfaceStyle = style;
  else ((UIViewController*)object).overrideUserInterfaceStyle = style;
  return YES;
}

nacre::NativeObjectRef ReadTraitObjectProperty(id object, const std::string& name) {
  if (name == "traitCollection" && HasTraits(object)) {
    UITraitCollection* traits = [(id<UITraitEnvironment>)object traitCollection];
    return {NacreKeep(traits), "UITraitCollection"};
  }
  return {};
}

static const void* kNacreTraitTargetKey = &kNacreTraitTargetKey;

bool TraitSetSubscription(id object, NSString* type, BOOL on, NacreTraitEmit emit,
                          std::string* error) {
  if (![type isEqualToString:@"traitchange"] || !HasTraits(object)) return false;
  NacreTraitTarget* target = objc_getAssociatedObject(object, kNacreTraitTargetKey);
  if (on) {
    if (target != nil) return true;
    target = [NacreTraitTarget new];
    target.emit = emit;
    // Only the seven traits JS can read are registered. When other traits change, JS cannot tell
    // what changed, so dispatching events for them would just be noise
    NSArray<UITrait>* watched = @[
      UITraitUserInterfaceStyle.class, UITraitDisplayScale.class,
      UITraitPreferredContentSizeCategory.class, UITraitHorizontalSizeClass.class,
      UITraitVerticalSizeClass.class, UITraitAccessibilityContrast.class,
      UITraitLayoutDirection.class
    ];
    target.registration =
        [(id<UITraitChangeObservable>)object registerForTraitChanges:watched
                                                         withTarget:target
                                                             action:@selector(traitsChanged:previous:)];
    objc_setAssociatedObject(object, kNacreTraitTargetKey, target,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  } else if (target != nil) {
    [(id<UITraitChangeObservable>)object unregisterForTraitChanges:target.registration];
    objc_setAssociatedObject(object, kNacreTraitTargetKey, nil,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  return true;
}

}  // namespace nacre_bridge
