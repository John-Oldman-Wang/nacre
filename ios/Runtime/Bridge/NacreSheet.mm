// Sheet presentation: UISheetPresentationController, UISheetPresentationControllerDetent,
// UISheetPresentationControllerDetentResolutionContext, and sheetPresentationController on
// UIViewController.
//
// Shares UISheetPresentationController.delegate via NacreAddDelegatePart so UIViewController's
// modal dismiss events (beforedismiss / dismiss / dismissattempt) and sheet detentchange coexist.

#import "NacreBridge.h"

#import <objc/runtime.h>

static const void* kNacreSheetDelegateKey = &kNacreSheetDelegateKey;

namespace nacre_bridge {

struct DetentRequest {
  id context = nil;
  BOOL resolved = NO;
  CGFloat height = 0;
};

static DetentRequest* gDetentRequest = nullptr;

static const char* SheetEffectClassName(UIVisualEffect* effect) {
  if ([effect isKindOfClass:UIBlurEffect.class]) return "UIBlurEffect";
  if ([effect isKindOfClass:UIVibrancyEffect.class]) return "UIVibrancyEffect";
  if ([effect isKindOfClass:UIGlassEffect.class]) return "UIGlassEffect";
  if ([effect isKindOfClass:UIGlassContainerEffect.class]) return "UIGlassContainerEffect";
  return "UIVisualEffect";
}

}  // namespace nacre_bridge

@interface NacreSheetDelegate : NSObject <UISheetPresentationControllerDelegate>
@property(nonatomic) BOOL listensDetentChange;
@end

@implementation NacreSheetDelegate
- (void)sheetPresentationControllerDidChangeSelectedDetentIdentifier:
    (UISheetPresentationController*)sheetPresentationController {
  if (!self.listensDetentChange) return;
  nacre_bridge::NacreEmitEvent(sheetPresentationController, "UISheetPresentationController",
                               @"detentchange");
}
@end

namespace nacre_bridge {

// ---- Properties ----
static id ReadSheetProperty(id object, NSString* key) {
  if ([object conformsToProtocol:@protocol(UISheetPresentationControllerDetentResolutionContext)]) {
    id<UISheetPresentationControllerDetentResolutionContext> ctx = object;
    if ([key isEqualToString:@"maximumDetentValue"]) return @(ctx.maximumDetentValue);
    return nil;
  }
  if ([object isKindOfClass:UISheetPresentationControllerDetent.class]) {
    UISheetPresentationControllerDetent* detent = (UISheetPresentationControllerDetent*)object;
    if ([key isEqualToString:@"identifier"]) return detent.identifier;
    return nil;
  }
  if ([object isKindOfClass:UISheetPresentationController.class]) {
    UISheetPresentationController* sheet = (UISheetPresentationController*)object;
    if ([key isEqualToString:@"prefersPageSizing"]) {
      if (@available(iOS 17.0, *)) return @(sheet.prefersPageSizing);
      return @NO;
    }
    if ([key isEqualToString:@"prefersEdgeAttachedInCompactHeight"]) {
      return @(sheet.prefersEdgeAttachedInCompactHeight);
    }
    if ([key isEqualToString:@"widthFollowsPreferredContentSizeWhenEdgeAttached"]) {
      return @(sheet.widthFollowsPreferredContentSizeWhenEdgeAttached);
    }
    if ([key isEqualToString:@"prefersGrabberVisible"]) return @(sheet.prefersGrabberVisible);
    if ([key isEqualToString:@"preferredCornerRadius"]) {
      CGFloat r = sheet.preferredCornerRadius;
      return r == UISheetPresentationControllerAutomaticDimension ? NSNull.null : @(r);
    }
    if ([key isEqualToString:@"selectedDetentIdentifier"]) {
      return sheet.selectedDetentIdentifier ?: NSNull.null;
    }
    if ([key isEqualToString:@"largestUndimmedDetentIdentifier"]) {
      return sheet.largestUndimmedDetentIdentifier ?: NSNull.null;
    }
    if ([key isEqualToString:@"prefersScrollingExpandsWhenScrolledToEdge"]) {
      return @(sheet.prefersScrollingExpandsWhenScrolledToEdge);
    }
  }
  return nil;
}

static BOOL WriteSheetProperty(id object, NSString* key, id value, std::string* error) {
  if (![object isKindOfClass:UISheetPresentationController.class]) return NO;
  UISheetPresentationController* sheet = (UISheetPresentationController*)object;
  if ([key isEqualToString:@"prefersPageSizing"]) {
    if (@available(iOS 17.0, *)) {
      sheet.prefersPageSizing = NACRE_BOOL(value, key);
    } else {
      *error = NacreNamedError(@"NotSupportedError", @"prefersPageSizing requires iOS 17+");
    }
    return YES;
  }
  if ([key isEqualToString:@"prefersEdgeAttachedInCompactHeight"]) {
    sheet.prefersEdgeAttachedInCompactHeight = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"widthFollowsPreferredContentSizeWhenEdgeAttached"]) {
    sheet.widthFollowsPreferredContentSizeWhenEdgeAttached = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"prefersGrabberVisible"]) {
    sheet.prefersGrabberVisible = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"preferredCornerRadius"]) {
    if (value == nil || value == NSNull.null) {
      sheet.preferredCornerRadius = UISheetPresentationControllerAutomaticDimension;
    } else if ([value isKindOfClass:NSNumber.class]) {
      double r = SafeNumber(value);
      if (!std::isfinite(r) || r < 0.0) {
        *error = NacreNamedError(@"RangeError",
                                 @"preferredCornerRadius must be a non-negative number or null");
        return YES;
      }
      sheet.preferredCornerRadius = (CGFloat)r;
    } else {
      *error = "preferredCornerRadius must be a number or null";
    }
    return YES;
  }
  if ([key isEqualToString:@"selectedDetentIdentifier"]) {
    if (value == nil || value == NSNull.null) {
      sheet.selectedDetentIdentifier = nil;
    } else if ([value isKindOfClass:NSString.class]) {
      sheet.selectedDetentIdentifier = value;
    } else {
      *error = "selectedDetentIdentifier must be a string or null";
    }
    return YES;
  }
  if ([key isEqualToString:@"largestUndimmedDetentIdentifier"]) {
    if (value == nil || value == NSNull.null) {
      sheet.largestUndimmedDetentIdentifier = nil;
    } else if ([value isKindOfClass:NSString.class]) {
      sheet.largestUndimmedDetentIdentifier = value;
    } else {
      *error = "largestUndimmedDetentIdentifier must be a string or null";
    }
    return YES;
  }
  if ([key isEqualToString:@"prefersScrollingExpandsWhenScrolledToEdge"]) {
    sheet.prefersScrollingExpandsWhenScrolledToEdge = NACRE_BOOL(value, key);
    return YES;
  }
  return NO;
}

// ---- Object properties ----
static nacre::NativeObjectRef ReadSheetObjectProperty(id object, const std::string& name) {
  if ([object isKindOfClass:UIViewController.class] && name == "sheetPresentationController") {
    UISheetPresentationController* sheet = ((UIViewController*)object).sheetPresentationController;
    return sheet != nil ? nacre::NativeObjectRef{NacreKeep(sheet), "UISheetPresentationController"}
                        : nacre::NativeObjectRef{};
  }
  if ([object conformsToProtocol:@protocol(UISheetPresentationControllerDetentResolutionContext)] &&
      name == "containerTraitCollection") {
    id<UISheetPresentationControllerDetentResolutionContext> ctx = object;
    return {NacreKeep(ctx.containerTraitCollection), "UITraitCollection"};
  }
  if ([object isKindOfClass:UISheetPresentationControllerDetent.class]) {
    UISheetPresentationControllerDetent* detent = (UISheetPresentationControllerDetent*)object;
    if (name == "@currentContext") {
      if (gDetentRequest == nullptr || gDetentRequest->context == nil) return {};
      return {NacreKeep(gDetentRequest->context),
              "UISheetPresentationControllerDetentResolutionContext"};
    }
    if (name == "backgroundEffect") {
      if (@available(iOS 26.1, *)) {
        UIVisualEffect* effect = detent.backgroundEffect;
        return effect != nil ? nacre::NativeObjectRef{NacreKeep(effect), SheetEffectClassName(effect)}
                             : nacre::NativeObjectRef{};
      }
      return {};
    }
  }
  if ([object isKindOfClass:UISheetPresentationController.class] && name == "sourceView") {
    UIView* view = ((UISheetPresentationController*)object).sourceView;
    return view != nil ? nacre::NativeObjectRef{NacreKeep(view), "UIView"}
                       : nacre::NativeObjectRef{};
  }
  return {};
}

static bool WriteSheetObjectProperty(id object, const std::string& name, id value,
                                     std::string* error) {
  if ([object isKindOfClass:UISheetPresentationController.class] && name == "sourceView") {
    if (value != nil && ![value isKindOfClass:UIView.class]) {
      *error = "sourceView must be a UIView or null";
      return true;
    }
    ((UISheetPresentationController*)object).sourceView = (UIView*)value;
    return true;
  }
  if ([object isKindOfClass:UISheetPresentationControllerDetent.class] &&
      name == "backgroundEffect") {
    if (value != nil && ![value isKindOfClass:UIVisualEffect.class]) {
      *error = "backgroundEffect must be a UIVisualEffect or null";
      return true;
    }
    if (@available(iOS 26.1, *)) {
      ((UISheetPresentationControllerDetent*)object).backgroundEffect = (UIVisualEffect*)value;
    } else {
      *error = NacreNamedError(@"NotSupportedError", @"backgroundEffect requires iOS 26.1+");
    }
    return true;
  }
  return false;
}

static void ReadSheetObjectArray(id object, const std::string& name,
                                 std::vector<nacre::NativeObjectRef>& refs) {
  if ([object isKindOfClass:UISheetPresentationController.class] && name == "detents") {
    for (UISheetPresentationControllerDetent* d in ((UISheetPresentationController*)object).detents) {
      refs.push_back({NacreKeep(d), "UISheetPresentationControllerDetent"});
    }
  }
}

static bool WriteSheetObjectArray(id object, const std::string& name,
                                  const std::vector<void*>& values, std::string* error) {
  if (![object isKindOfClass:UISheetPresentationController.class] || name != "detents") {
    return false;
  }
  if (values.empty()) {
    *error = NacreNamedError(@"RangeError", @"detents cannot be empty");
    return true;
  }
  NSMutableArray<UISheetPresentationControllerDetent*>* list =
      [NSMutableArray arrayWithCapacity:values.size()];
  for (void* ptr : values) {
    id item = (__bridge id)ptr;
    if (![item isKindOfClass:UISheetPresentationControllerDetent.class]) {
      *error = "detents must be an array of UISheetPresentationControllerDetent";
      return true;
    }
    [list addObject:item];
  }
  ((UISheetPresentationController*)object).detents = list;
  return true;
}

// ---- Methods ----
static bool CallSheetVoid(id object, const std::string& name) {
  if ([object isKindOfClass:UISheetPresentationController.class] && name == "invalidateDetents") {
    [((UISheetPresentationController*)object) invalidateDetents];
    return true;
  }
  return false;
}

static bool CallSheetMethod(id object, NSString* sel, const NacreArgs& args, std::string* out,
                            std::string* error) {
  if ([object isKindOfClass:UISheetPresentationController.class] &&
      [sel isEqualToString:@"animateChanges:"]) {
    NSInteger blockId = NACRE_INT(args.value(0), @"animateChanges");
    [((UISheetPresentationController*)object) animateChanges:^{
      NacreCallBlock(blockId, @"[]");
    }];
    *out = "null";
    return true;
  }
  if ([object isKindOfClass:UISheetPresentationControllerDetent.class]) {
    UISheetPresentationControllerDetent* detent = (UISheetPresentationControllerDetent*)object;
    if ([sel isEqualToString:@"resolvedValueInContext:"]) {
      // nacre:ownership-exempt resolvedValueInContext: -- read-only lookup, no hold
      id ctx = args.object(0);
      if (![ctx conformsToProtocol:@protocol(UISheetPresentationControllerDetentResolutionContext)]) {
        *error = "resolvedValueInContext needs a UISheetPresentationControllerDetentResolutionContext";
        return true;
      }
      CGFloat v = [detent resolvedValueInContext:ctx];
      if (!std::isfinite(v) || v == UISheetPresentationControllerDetentInactive) {
        *out = "null";
      } else {
        *out = EncodeJSON(@(v));
      }
      return true;
    }
    if ([sel isEqualToString:@"nacre:provideDetentHeight:"]) {
      id val = args.value(0);
      if (gDetentRequest != nullptr) {
        if (val != nil && val != NSNull.null && [val isKindOfClass:NSNumber.class]) {
          double h = SafeNumber(val);
          if (std::isfinite(h) && h > 0.0) {
            gDetentRequest->resolved = YES;
            gDetentRequest->height = (CGFloat)h;
          }
        }
      }
      *out = "null";
      return true;
    }
  }
  return false;
}

// ---- Class methods ----
static bool SheetClassCallObject(const std::string& className, NSString* sel,
                                 const NacreArgs& args, nacre::NativeObjectRef* out,
                                 std::string* error) {
  if (className != "UISheetPresentationControllerDetent") return false;
  if ([sel isEqualToString:@"mediumDetent"]) {
    *out = {NacreKeep([UISheetPresentationControllerDetent mediumDetent]),
            "UISheetPresentationControllerDetent"};
    return true;
  }
  if ([sel isEqualToString:@"largeDetent"]) {
    *out = {NacreKeep([UISheetPresentationControllerDetent largeDetent]),
            "UISheetPresentationControllerDetent"};
    return true;
  }
  if ([sel isEqualToString:@"customDetentWithIdentifier:height:"]) {
    id rawId = args.value(0);
    NSString* ident = [rawId isKindOfClass:NSString.class] ? rawId : nil;
    id rawHeight = args.value(1);
    if (![rawHeight isKindOfClass:NSNumber.class]) {
      *error = "customDetent: height must be a number";
      return true;
    }
    double h = SafeNumber(rawHeight);
    if (!std::isfinite(h) || h <= 0.0) {
      *error = NacreNamedError(@"RangeError", @"customDetent: height must be a positive number");
      return true;
    }
    UISheetPresentationControllerDetent* detent = [UISheetPresentationControllerDetent
        customDetentWithIdentifier:ident
                          resolver:^CGFloat(id<UISheetPresentationControllerDetentResolutionContext> ctx) {
                            (void)ctx;
                            return (CGFloat)h;
                          }];
    *out = {NacreKeep(detent), "UISheetPresentationControllerDetent"};
    return true;
  }
  if ([sel isEqualToString:@"customDetentWithIdentifier:resolver"]) {
    id rawId = args.value(0);
    NSString* ident = [rawId isKindOfClass:NSString.class] ? rawId : nil;
    __block __weak UISheetPresentationControllerDetent* weakDetent = nil;
    UISheetPresentationControllerDetent* detent = [UISheetPresentationControllerDetent
        customDetentWithIdentifier:ident
                          resolver:^CGFloat(id<UISheetPresentationControllerDetentResolutionContext> ctx) {
                            DetentRequest req;
                            req.context = ctx;
                            req.resolved = NO;
                            req.height = UISheetPresentationControllerDetentInactive;
                            DetentRequest* outer = gDetentRequest;
                            gDetentRequest = &req;
                            UISheetPresentationControllerDetent* strong = weakDetent;
                            if (strong != nil) {
                              NacreEmitEventSync(strong, "UISheetPresentationControllerDetent",
                                                 @"@resolve", nil);
                            }
                            gDetentRequest = outer;
                            return req.resolved ? req.height
                                                : UISheetPresentationControllerDetentInactive;
                          }];
    weakDetent = detent;
    *out = {NacreKeep(detent), "UISheetPresentationControllerDetent"};
    return true;
  }
  return false;
}

// ---- Subscription ----
static NacreSubscribed SheetSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  (void)error;
  if (![object isKindOfClass:UISheetPresentationController.class]) return false;
  if (![type isEqualToString:@"detentchange"]) return false;
  UISheetPresentationController* sheet = (UISheetPresentationController*)object;
  NacreSheetDelegate* part = objc_getAssociatedObject(sheet, kNacreSheetDelegateKey);
  if (on) {
    if (part == nil) {
      part = [NacreSheetDelegate new];
      objc_setAssociatedObject(sheet, kNacreSheetDelegateKey, part,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    part.listensDetentChange = YES;
    NacreAddDelegatePart(sheet, part);
  } else if (part != nil) {
    part.listensDetentChange = NO;
    NacreRemoveDelegatePart(sheet, part);
    objc_setAssociatedObject(sheet, kNacreSheetDelegateKey, nil,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  return true;
}

}  // namespace nacre_bridge

@interface NacreSheetDomain : NSObject
@end
@implementation NacreSheetDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "sheet";
  d.classes = {
      UISheetPresentationController.class,
      UISheetPresentationControllerDetent.class,
      UIViewController.class,
      NSObject.class,
  };
  d.read = nacre_bridge::ReadSheetProperty;
  d.write = nacre_bridge::WriteSheetProperty;
  d.readObject = nacre_bridge::ReadSheetObjectProperty;
  d.writeObject = nacre_bridge::WriteSheetObjectProperty;
  d.readObjectArray = nacre_bridge::ReadSheetObjectArray;
  d.writeObjectArray = nacre_bridge::WriteSheetObjectArray;
  d.callVoid = nacre_bridge::CallSheetVoid;
  d.call = nacre_bridge::CallSheetMethod;
  d.classCallObject = nacre_bridge::SheetClassCallObject;
  d.subscribe = nacre_bridge::SheetSubscribe;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
