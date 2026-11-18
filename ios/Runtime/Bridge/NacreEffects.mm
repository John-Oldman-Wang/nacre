// Blur and glass: UIVisualEffectView and the effects it shows: UIVisualEffect (base class),
// UIBlurEffect, UIVibrancyEffect, UIGlassEffect, UIGlassContainerEffect.
//
// One domain per file, each entry point returns whether it claims the call. This domain is
// **registered** (the +load at the end of the file, see NacreRegisterDomain in NacreExtension.h);
// the core does not know about it, so every function is static.
//
// A few measured facts (iPhone Air simulator, iOS 27.2); the code below follows them:
//
//   - Blur and vibrancy are immutable: copy returns self, and assigning one to a view and reading
//     it back gives the same pointer. Glass and glass containers have writable properties: the
//     view's effect has copy semantics and stores a copy taken at assignment, and **each read of
//     effect returns yet another new object**. So a read wraps a fresh object by its class instead
//     of looking for "the one that was written": that object can later be changed to differ from
//     what the view holds, and passing it off as the value read back would be a wrong answer.
//   - Calling addSubview / insertSubview directly on an effect view makes UIKit throw
//     NSInternalInconsistencyException (also for a view without an effect). This is intercepted
//     before the call with an error pointing to contentView, rather than relying on the entry
//     point's exception fallback.
//   - contentView is created lazily (a glass view whose contentView was never read has empty
//     subviews); once created it stays the same object when the effect is changed or cleared.
//
// Not done: UIColorEffect (its only factory method, +effectWithColor:, exists only from iOS 26.1,
// and the minimum version is 26.0).

#import "NacreBridge.h"

namespace nacre_bridge {

// No extraDark: the header marks it API_UNAVAILABLE(ios); only tvOS has it.
// This table has no aliases and no deprecated values
NACRE_ENUM_MAP(BlurEffectStyle, UIBlurEffectStyle,
               @"extraLight": @(UIBlurEffectStyleExtraLight),
               @"light": @(UIBlurEffectStyleLight),
               @"dark": @(UIBlurEffectStyleDark),
               @"regular": @(UIBlurEffectStyleRegular),
               @"prominent": @(UIBlurEffectStyleProminent),
               @"systemUltraThinMaterial": @(UIBlurEffectStyleSystemUltraThinMaterial),
               @"systemThinMaterial": @(UIBlurEffectStyleSystemThinMaterial),
               @"systemMaterial": @(UIBlurEffectStyleSystemMaterial),
               @"systemThickMaterial": @(UIBlurEffectStyleSystemThickMaterial),
               @"systemChromeMaterial": @(UIBlurEffectStyleSystemChromeMaterial),
               @"systemUltraThinMaterialLight": @(UIBlurEffectStyleSystemUltraThinMaterialLight),
               @"systemThinMaterialLight": @(UIBlurEffectStyleSystemThinMaterialLight),
               @"systemMaterialLight": @(UIBlurEffectStyleSystemMaterialLight),
               @"systemThickMaterialLight": @(UIBlurEffectStyleSystemThickMaterialLight),
               @"systemChromeMaterialLight": @(UIBlurEffectStyleSystemChromeMaterialLight),
               @"systemUltraThinMaterialDark": @(UIBlurEffectStyleSystemUltraThinMaterialDark),
               @"systemThinMaterialDark": @(UIBlurEffectStyleSystemThinMaterialDark),
               @"systemMaterialDark": @(UIBlurEffectStyleSystemMaterialDark),
               @"systemThickMaterialDark": @(UIBlurEffectStyleSystemThickMaterialDark),
               @"systemChromeMaterialDark": @(UIBlurEffectStyleSystemChromeMaterialDark))

NACRE_ENUM_MAP(VibrancyEffectStyle, UIVibrancyEffectStyle,
               @"label": @(UIVibrancyEffectStyleLabel),
               @"secondaryLabel": @(UIVibrancyEffectStyleSecondaryLabel),
               @"tertiaryLabel": @(UIVibrancyEffectStyleTertiaryLabel),
               @"quaternaryLabel": @(UIVibrancyEffectStyleQuaternaryLabel),
               @"fill": @(UIVibrancyEffectStyleFill),
               @"secondaryFill": @(UIVibrancyEffectStyleSecondaryFill),
               @"tertiaryFill": @(UIVibrancyEffectStyleTertiaryFill),
               @"separator": @(UIVibrancyEffectStyleSeparator))

NACRE_ENUM_MAP(GlassEffectStyle, UIGlassEffectStyle,
               @"regular": @(UIGlassEffectStyleRegular),
               @"clear": @(UIGlassEffectStyleClear))

// Which JS class wraps an effect read back that has no existing wrapper
static const char* EffectClassName(UIVisualEffect* effect) {
  if ([effect isKindOfClass:UIBlurEffect.class]) return "UIBlurEffect";
  if ([effect isKindOfClass:UIVibrancyEffect.class]) return "UIVibrancyEffect";
  if ([effect isKindOfClass:UIGlassEffect.class]) return "UIGlassEffect";
  if ([effect isKindOfClass:UIGlassContainerEffect.class]) return "UIGlassContainerEffect";
  return "UIVisualEffect";
}

// ---- Factories (class methods) ----
static bool EffectsClassCall(const std::string& className, NSString* sel,
                             const NacreArgs& args, nacre::NativeObjectRef* out,
                             std::string* error) {
  if (className == "UIBlurEffect" && [sel isEqualToString:@"effectWithStyle:"]) {
    id given = args.value(0);
    UIBlurEffectStyle style;
    if (!BlurEffectStyleFromName(given, &style)) {
      *error = EnumError(@"style", given, NamesForBlurEffectStyle());
      return true;
    }
    *out = {NacreKeep([UIBlurEffect effectWithStyle:style]), "UIBlurEffect"};
    return true;
  }
  if (className == "UIGlassEffect" && [sel isEqualToString:@"effectWithStyle:"]) {
    id given = args.value(0);
    UIGlassEffectStyle style;
    if (!GlassEffectStyleFromName(given, &style)) {
      *error = EnumError(@"style", given, NamesForGlassEffectStyle());
      return true;
    }
    *out = {NacreKeep([UIGlassEffect effectWithStyle:style]), "UIGlassEffect"};
    return true;
  }
  // A vibrancy effect is built from a blur effect. After it is built, the blur effect cannot be
  // read back (the header has no such property), so there is no ownership edge for the JS side to
  // record
  // nacre:ownership-exempt effectForBlurEffect: -- cannot be read back after creation; no edge
  // whose identity must be kept
  // nacre:ownership-exempt effectForBlurEffect:style: -- same as above
  if (className == "UIVibrancyEffect" &&
      ([sel isEqualToString:@"effectForBlurEffect:"] ||
       [sel isEqualToString:@"effectForBlurEffect:style:"])) {
    id given = args.object(0);
    // Measured: passing nil does not crash and yields an effect with nothing behind it; it is not
    // let through here
    if (![given isKindOfClass:UIBlurEffect.class]) {
      *error = "effectForBlurEffect needs a UIBlurEffect";
      return true;
    }
    UIBlurEffect* blur = (UIBlurEffect*)given;
    if ([sel isEqualToString:@"effectForBlurEffect:"]) {
      *out = {NacreKeep([UIVibrancyEffect effectForBlurEffect:blur]), "UIVibrancyEffect"};
      return true;
    }
    id styleName = args.value(1);
    UIVibrancyEffectStyle style;
    if (!VibrancyEffectStyleFromName(styleName, &style)) {
      *error = EnumError(@"style", styleName, NamesForVibrancyEffectStyle());
      return true;
    }
    *out = {NacreKeep([UIVibrancyEffect effectForBlurEffect:blur style:style]),
            "UIVibrancyEffect"};
    return true;
  }
  return false;
}

// ---- Construction ----
static bool EffectsConstruct(const std::string& className, const NacreArgs& args,
                             nacre::NativeObjectRef* out, std::string* error) {
  if (className == "UIVisualEffectView") {
    // The effect is nullable. Objects are not converted: if given it must be a UIVisualEffect;
    // scalars such as a string or a number (object slot empty, scalar slot not null) are rejected
    // too, not treated as "not given"
    id effect = args.object(0);
    id scalar = args.value(0);
    BOOL scalarGiven = scalar != nil && scalar != NSNull.null;
    if (scalarGiven || (effect != nil && ![effect isKindOfClass:UIVisualEffect.class])) {
      *error = "UIVisualEffectView needs a UIVisualEffect or null";
      return true;
    }
    *out = {NacreKeep([[UIVisualEffectView alloc] initWithEffect:(UIVisualEffect*)effect]),
            className};
    return true;
  }
  // The header provides no factory method for it; it is a plain init
  if (className == "UIGlassContainerEffect") {
    *out = {NacreKeep([[UIGlassContainerEffect alloc] init]), className};
    return true;
  }
  return false;
}

// ---- Properties ----
static id ReadEffectsProperty(id object, NSString* key) {
  if ([object isKindOfClass:UIGlassEffect.class]) {
    if ([key isEqualToString:@"isInteractive"]) return @(((UIGlassEffect*)object).isInteractive);
  }
  if ([object isKindOfClass:UIGlassContainerEffect.class]) {
    if ([key isEqualToString:@"spacing"]) return @(((UIGlassContainerEffect*)object).spacing);
  }
  return nil;
}

static BOOL WriteEffectsProperty(id object, NSString* key, id value, std::string* error) {
  if ([object isKindOfClass:UIGlassEffect.class]) {
    if ([key isEqualToString:@"isInteractive"]) {
      ((UIGlassEffect*)object).interactive = NACRE_BOOL(value, key);
      return YES;
    }
  }
  if ([object isKindOfClass:UIGlassContainerEffect.class]) {
    if ([key isEqualToString:@"spacing"]) {
      double spacing = NACRE_NUM(value, key);
      // It is the distance at which elements start to merge. Measured: UIKit stores negative values
      // as given, but the header does not say what a negative distance means, so it is rejected
      // rather than left for the system to guess
      if (spacing < 0) {
        *error = "spacing must be a non-negative number";
        return YES;
      }
      ((UIGlassContainerEffect*)object).spacing = spacing;
      return YES;
    }
  }
  return NO;
}

static nacre::NativeObjectRef ReadEffectsObjectProperty(id object, const std::string& name) {
  if ([object isKindOfClass:UIVisualEffectView.class]) {
    UIVisualEffectView* view = (UIVisualEffectView*)object;
    if (name == "effect") {
      UIVisualEffect* effect = view.effect;
      return {NacreKeep(effect), EffectClassName(effect)};
    }
    // The actual class is the private _UIVisualEffectContentView; wrapped as UIView
    if (name == "contentView") return {NacreKeep(view.contentView), "UIView"};
  }
  if ([object isKindOfClass:UIGlassEffect.class] && name == "tintColor") {
    return {NacreKeep(((UIGlassEffect*)object).tintColor), "UIColor"};
  }
  return {};
}

// Writing object values. Following Web IDL: objects are not converted, null is allowed, and a given
// object must be of the required class. This channel returns bool (claimed or not), so
// NACRE_OBJECT_OR_NIL cannot be used (that macro is written for functions returning void); the same
// logic is spelled out here
static bool WriteEffectsObjectProperty(id object, const std::string& name, id value,
                                       std::string* error) {
  if ([object isKindOfClass:UIVisualEffectView.class] && name == "effect") {
    if (value != nil && ![value isKindOfClass:UIVisualEffect.class]) {
      ObjectTypeError(name, "UIVisualEffect", true, error);
      return true;
    }
    ((UIVisualEffectView*)object).effect = (UIVisualEffect*)value;
    return true;
  }
  if ([object isKindOfClass:UIGlassEffect.class] && name == "tintColor") {
    if (value != nil && ![value isKindOfClass:UIColor.class]) {
      ObjectTypeError(name, "UIColor", true, error);
      return true;
    }
    ((UIGlassEffect*)object).tintColor = (UIColor*)value;
    return true;
  }
  return false;
}

// ---- Methods ----
// Does one thing only: stop "adding a subview directly to an effect view" before the call. This
// domain is asked before the domain UIView lives in (deeper inheritance is asked first), so it gets
// its turn.
//
// Without this, UIKit throws NSInternalInconsistencyException itself and the entry point's
// exception fallback catches it; but that layer is a fallback, not the intended path. And this is
// the most common mistake with this class, worth an error that says clearly where to add the view
static bool EffectsCallMethod(id object, NSString* sel, const NacreArgs& args,
                              std::string* out, std::string* error) {
  if (![object isKindOfClass:UIVisualEffectView.class]) return false;
  if ([sel isEqualToString:@"addSubview:"] || [sel hasPrefix:@"insertSubview:"]) {
    NSString* method = [sel componentsSeparatedByString:@":"].firstObject;
    *error = [NSString stringWithFormat:@"%@: a UIVisualEffectView takes no subviews of "
                                        @"its own; add them to its contentView",
                                        method]
                 .UTF8String;
    *out = "null";
    return true;
  }
  return false;
}

}  // namespace nacre_bridge

// ---- Registration ----
// Two classes are listed: the effect view, and the effect base class (all four effects are its
// subclasses)
@interface NacreEffectsDomain : NSObject
@end
@implementation NacreEffectsDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "effects";
  d.classes = {UIVisualEffectView.class, UIVisualEffect.class};
  d.read = nacre_bridge::ReadEffectsProperty;
  d.write = nacre_bridge::WriteEffectsProperty;
  d.readObject = nacre_bridge::ReadEffectsObjectProperty;
  d.writeObject = nacre_bridge::WriteEffectsObjectProperty;
  d.call = nacre_bridge::EffectsCallMethod;
  d.construct = nacre_bridge::EffectsConstruct;
  d.classCallObject = nacre_bridge::EffectsClassCall;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
