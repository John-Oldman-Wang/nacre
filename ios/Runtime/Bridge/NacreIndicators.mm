// Two views that show "in progress": UIActivityIndicatorView (spinner) and UIProgressView (progress
// bar).
//
// One domain per file, holding its branches on every channel; each entry point returns whether it
// claims the call. This domain is **registered** (the +load at the end of the file, see
// NacreRegisterDomain in NacreExtension.h); the core does not know about it, so every function is
// static.
//
// Both classes are UIView subclasses, not UIControl: they have no events, so there is no
// subscription here. The UIView members (frame, isHidden, sizeToFit...) are not here: this domain
// says "not mine" to every name it does not know, and the dispatcher goes on to ask the core view
// domain.
//
// Not bound:
//   - The two initializers that take a style (initWithActivityIndicatorStyle: /
//     initWithProgressViewStyle:). The only difference from "init, then write the style" is the
//     initial frame (measured: spinner 20x20 vs 0x0, progress bar width 160 vs 0); on the JS side
//     sizeToFit() or constraints give the same result
//   - UIProgressView.observedProgress: needs NSProgress first
//   - The three UIActivityIndicatorViewStyle values deprecated since iOS 13

#import "NacreBridge.h"

namespace nacre_bridge {

// Only these two. The header's other three (WhiteLarge / White / Gray) are deprecated since iOS 13,
// and measured, writing them also changes the color; not bound
NACRE_ENUM_MAP(ActivityIndicatorStyle, UIActivityIndicatorViewStyle,
               @"medium": @(UIActivityIndicatorViewStyleMedium),
               @"large": @(UIActivityIndicatorViewStyleLarge))

NACRE_ENUM_MAP(ProgressViewStyle, UIProgressViewStyle,
               @"default": @(UIProgressViewStyleDefault),
               @"bar": @(UIProgressViewStyleBar))

// ---- Construction ----
// Both go through init. The initializers that take a style are not bound; see the top of the file
// for why
static bool IndicatorsConstruct(const std::string& className, const NacreArgs& args,
                                nacre::NativeObjectRef* out, std::string* error) {
  if (className == "UIActivityIndicatorView") {
    *out = {NacreKeep([[UIActivityIndicatorView alloc] init]), className};
    return true;
  }
  if (className == "UIProgressView") {
    *out = {NacreKeep([[UIProgressView alloc] init]), className};
    return true;
  }
  return false;
}

// ---- Properties ----
static id ReadIndicatorsProperty(id object, NSString* key) {
  if ([object isKindOfClass:UIActivityIndicatorView.class]) {
    UIActivityIndicatorView* spinner = (UIActivityIndicatorView*)object;
    if ([key isEqualToString:@"activityIndicatorViewStyle"]) {
      // The three deprecated values cannot be written from JS, so no value outside the table can be
      // read here
      return NameForActivityIndicatorStyle(spinner.activityIndicatorViewStyle) ?: @"medium";
    }
    if ([key isEqualToString:@"hidesWhenStopped"]) return @(spinner.hidesWhenStopped);
    if ([key isEqualToString:@"isAnimating"]) return @(spinner.isAnimating);
    return nil;
  }
  if ([object isKindOfClass:UIProgressView.class]) {
    UIProgressView* bar = (UIProgressView*)object;
    if ([key isEqualToString:@"progressViewStyle"]) {
      return NameForProgressViewStyle(bar.progressViewStyle) ?: @"default";
    }
    // Native stores a float. Convert to double before handing it out: JS then reads the exact value
    // of this 32-bit number (0.3 reads back as 0.30000001192092896), equal to Math.fround(0.3),
    // without depending on how JSON encoding writes floats
    if ([key isEqualToString:@"progress"]) return @((double)bar.progress);
    return nil;
  }
  return nil;
}

static BOOL WriteIndicatorsProperty(id object, NSString* key, id value,
                                    std::string* error) {
  if ([object isKindOfClass:UIActivityIndicatorView.class]) {
    UIActivityIndicatorView* spinner = (UIActivityIndicatorView*)object;
    if ([key isEqualToString:@"activityIndicatorViewStyle"]) {
      UIActivityIndicatorViewStyle style;
      if (!ActivityIndicatorStyleFromName(value, &style)) {
        *error = EnumError(key, value, NamesForActivityIndicatorStyle());
        return YES;
      }
      spinner.activityIndicatorViewStyle = style;
      return YES;
    }
    if ([key isEqualToString:@"hidesWhenStopped"]) {
      spinner.hidesWhenStopped = NACRE_BOOL(value, key);
      return YES;
    }
    return NO;
  }
  if ([object isKindOfClass:UIProgressView.class]) {
    UIProgressView* bar = (UIProgressView*)object;
    if ([key isEqualToString:@"progressViewStyle"]) {
      UIProgressViewStyle style;
      if (!ProgressViewStyleFromName(value, &style)) {
        *error = EnumError(key, value, NamesForProgressViewStyle());
        return YES;
      }
      bar.progressViewStyle = style;
      return YES;
    }
    // Values outside 0 to 1 are not rejected: the header says "values outside are pinned", and
    // measured, they are clamped to the ends. That is the platform's own range handling, and we
    // follow it
    if ([key isEqualToString:@"progress"]) {
      bar.progress = (float)NACRE_NUM(value, key);
      return YES;
    }
    return NO;
  }
  return NO;
}

// ---- Object properties: colors and images ----
// Colors are strings on the JS side; what crosses the bridge is a UIColor object (strings are
// parsed and pooled in JS, see 16-color.js), so they go through the object channel
static nacre::NativeObjectRef ReadIndicatorsObjectProperty(id object,
                                                           const std::string& name) {
  if ([object isKindOfClass:UIActivityIndicatorView.class]) {
    // null_resettable: always has a value when read; when never set it is the system default color
    if (name == "color") {
      return {NacreKeep(((UIActivityIndicatorView*)object).color), "UIColor"};
    }
    return {};
  }
  if ([object isKindOfClass:UIProgressView.class]) {
    UIProgressView* bar = (UIProgressView*)object;
    if (name == "progressTintColor") return {NacreKeep(bar.progressTintColor), "UIColor"};
    if (name == "trackTintColor") return {NacreKeep(bar.trackTintColor), "UIColor"};
    if (name == "progressImage") return {NacreKeep(bar.progressImage), "UIImage"};
    if (name == "trackImage") return {NacreKeep(bar.trackImage), "UIImage"};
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

static bool WriteIndicatorsObjectProperty(id object, const std::string& name, id value,
                                          std::string* error) {
  if ([object isKindOfClass:UIActivityIndicatorView.class]) {
    if (name == "color") {
      // Writing nil falls back to the default color; it does not mean "no color"
      if (TypedOrNil(value, UIColor.class, "UIColor", name, error)) {
        ((UIActivityIndicatorView*)object).color = (UIColor*)value;
      }
      return true;
    }
    return false;
  }
  if ([object isKindOfClass:UIProgressView.class]) {
    UIProgressView* bar = (UIProgressView*)object;
    if (name == "progressTintColor") {
      if (TypedOrNil(value, UIColor.class, "UIColor", name, error)) {
        bar.progressTintColor = (UIColor*)value;
      }
      return true;
    }
    if (name == "trackTintColor") {
      if (TypedOrNil(value, UIColor.class, "UIColor", name, error)) {
        bar.trackTintColor = (UIColor*)value;
      }
      return true;
    }
    if (name == "progressImage") {
      if (TypedOrNil(value, UIImage.class, "UIImage", name, error)) {
        bar.progressImage = (UIImage*)value;
      }
      return true;
    }
    if (name == "trackImage") {
      if (TypedOrNil(value, UIImage.class, "UIImage", name, error)) {
        bar.trackImage = (UIImage*)value;
      }
      return true;
    }
    return false;
  }
  return false;
}

// ---- Methods ----
static bool IndicatorsCallMethod(id object, NSString* sel, const NacreArgs& args,
                                 std::string* out, std::string* error) {
  if ([object isKindOfClass:UIActivityIndicatorView.class]) {
    UIActivityIndicatorView* spinner = (UIActivityIndicatorView*)object;
    if ([sel isEqualToString:@"startAnimating"]) {
      [spinner startAnimating];
      *out = "null";
      return true;
    }
    if ([sel isEqualToString:@"stopAnimating"]) {
      [spinner stopAnimating];
      *out = "null";
      return true;
    }
    return false;
  }
  if ([object isKindOfClass:UIProgressView.class]) {
    if ([sel isEqualToString:@"setProgress:animated:"]) {
      *out = "null";
      float progress = (float)NACRE_NUM(args.value(0), @"progress");
      BOOL animated = NACRE_BOOL(args.value(1), @"animated");
      [(UIProgressView*)object setProgress:progress animated:animated];
      return true;
    }
    return false;
  }
  return false;
}

}  // namespace nacre_bridge

// ---- Registration ----
@interface NacreIndicatorsDomain : NSObject
@end
@implementation NacreIndicatorsDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "indicators";
  d.classes = {UIActivityIndicatorView.class, UIProgressView.class};
  d.read = nacre_bridge::ReadIndicatorsProperty;
  d.write = nacre_bridge::WriteIndicatorsProperty;
  d.readObject = nacre_bridge::ReadIndicatorsObjectProperty;
  d.writeObject = nacre_bridge::WriteIndicatorsObjectProperty;
  d.call = nacre_bridge::IndicatorsCallMethod;
  d.construct = nacre_bridge::IndicatorsConstruct;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
