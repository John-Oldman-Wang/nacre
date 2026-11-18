// Haptic feedback: UIFeedbackGenerator and its three subclasses.
//
// One domain per file, each entry point returns whether it claims the call. This domain is
// **registered** (the +load at the end of the file, see NacreRegisterDomain in NacreExtension.h);
// the core does not know about it, so every function is static.
//
// Only the view-bound factory methods are exposed (the +feedbackGeneratorForView: group, iOS 17.5).
// -init and -initWithStyle: are marked as to-be-deprecated in the header, and our minimum is iOS
// 26, so there is no reason to offer an entry point on its way out. The variants with a touch
// location (...AtLocation:) are not done.

#import "NacreBridge.h"

namespace nacre_bridge {

NACRE_ENUM_MAP(ImpactFeedbackStyle, UIImpactFeedbackStyle,
               @"light": @(UIImpactFeedbackStyleLight),
               @"medium": @(UIImpactFeedbackStyleMedium),
               @"heavy": @(UIImpactFeedbackStyleHeavy),
               @"soft": @(UIImpactFeedbackStyleSoft),
               @"rigid": @(UIImpactFeedbackStyleRigid))

NACRE_ENUM_MAP(NotificationFeedbackType, UINotificationFeedbackType,
               @"success": @(UINotificationFeedbackTypeSuccess),
               @"warning": @(UINotificationFeedbackTypeWarning),
               @"error": @(UINotificationFeedbackTypeError))

// Take the "which view to bind to" argument. If it is not a view, fill in the error rather than
// swallowing it as nil
static UIView* BoundView(const NacreArgs& args, size_t i, const char* what,
                         std::string* error) {
  id given = args.object(i);
  if ([given isKindOfClass:UIView.class]) return (UIView*)given;
  *error = std::string(what) + " needs a UIView";
  return nil;
}

// ---- Factories (class methods) ----
static bool FeedbackClassCall(const std::string& className, NSString* sel,
                              const NacreArgs& args, nacre::NativeObjectRef* out,
                              std::string* error) {
  if (className == "UIImpactFeedbackGenerator" &&
      [sel isEqualToString:@"feedbackGeneratorWithStyle:forView:"]) {
    id given = args.value(0);
    UIImpactFeedbackStyle style;
    if (!ImpactFeedbackStyleFromName(given, &style)) {
      *error = EnumError(@"style", given, NamesForImpactFeedbackStyle());
      return true;
    }
    UIView* view = BoundView(args, 1, "forView", error);
    if (view == nil) return true;
    *out = {NacreKeep([UIImpactFeedbackGenerator feedbackGeneratorWithStyle:style
                                                                          forView:view]),
            "UIImpactFeedbackGenerator"};
    return true;
  }
  if (![sel isEqualToString:@"feedbackGeneratorForView:"]) return false;
  if (className == "UISelectionFeedbackGenerator") {
    UIView* view = BoundView(args, 0, "feedbackGeneratorForView", error);
    if (view == nil) return true;
    *out = {NacreKeep([UISelectionFeedbackGenerator feedbackGeneratorForView:view]),
            "UISelectionFeedbackGenerator"};
    return true;
  }
  if (className == "UINotificationFeedbackGenerator") {
    UIView* view = BoundView(args, 0, "feedbackGeneratorForView", error);
    if (view == nil) return true;
    *out = {NacreKeep([UINotificationFeedbackGenerator feedbackGeneratorForView:view]),
            "UINotificationFeedbackGenerator"};
    return true;
  }
  return false;
}

// ---- Methods ----
static bool FeedbackCallMethod(id object, NSString* sel, const NacreArgs& args,
                               std::string* out, std::string* error) {
  if (![object isKindOfClass:UIFeedbackGenerator.class]) return false;
  *out = "null";
  // Get the haptic engine ready in advance to reduce latency when it actually fires. All three
  // subclasses have it
  if ([sel isEqualToString:@"prepare"]) {
    [(UIFeedbackGenerator*)object prepare];
    return true;
  }
  if ([object isKindOfClass:UIImpactFeedbackGenerator.class]) {
    UIImpactFeedbackGenerator* impact = (UIImpactFeedbackGenerator*)object;
    if ([sel isEqualToString:@"impactOccurred"]) {
      [impact impactOccurred];
      return true;
    }
    if ([sel isEqualToString:@"impactOccurredWithIntensity:"]) {
      double intensity = NACRE_NUM(args.value(0), @"intensity");
      // The header gives no range; Apple's documentation says 0 to 1. Nothing is promised about
      // values outside it, so they are rejected rather than left for the system to guess
      if (!(intensity >= 0 && intensity <= 1)) {
        *error = "intensity must be a number between 0 and 1";
        return true;
      }
      [impact impactOccurredWithIntensity:intensity];
      return true;
    }
  }
  if ([object isKindOfClass:UISelectionFeedbackGenerator.class] &&
      [sel isEqualToString:@"selectionChanged"]) {
    [(UISelectionFeedbackGenerator*)object selectionChanged];
    return true;
  }
  if ([object isKindOfClass:UINotificationFeedbackGenerator.class] &&
      [sel isEqualToString:@"notificationOccurred:"]) {
    UINotificationFeedbackType type;
    if (!NotificationFeedbackTypeFromName(args.value(0), &type)) {
      *error = EnumError(@"notificationOccurred", args.value(0),
                         NamesForNotificationFeedbackType());
      return true;
    }
    [(UINotificationFeedbackGenerator*)object notificationOccurred:type];
    return true;
  }
  return false;
}

}  // namespace nacre_bridge

// ---- Registration ----
@interface NacreFeedbackDomain : NSObject
@end
@implementation NacreFeedbackDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "feedback";
  d.classes = {UIFeedbackGenerator.class};
  d.call = nacre_bridge::FeedbackCallMethod;
  d.classCallObject = nacre_bridge::FeedbackClassCall;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
