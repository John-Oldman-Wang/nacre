// Creating objects: class methods and constructors.
//
// Kept apart from NacreMethods.mm because these are two capability domains: "make a thing" and "do
// something to an existing thing". The unit of change differs too: adding a new class touches this
// file, adding methods to an existing class does not.
#import "NacreBridge.h"
#import <objc/runtime.h>

const void* kNacreDisplayLinkTargetKey = &kNacreDisplayLinkTargetKey;

namespace nacre_bridge {

nacre::NativeObjectRef CallClassObjectMethod(const std::string& className,
                                             const std::string& name,
                                             const std::string& argsJSON,
                                             const std::vector<void*>& argPtrs,
                                             std::string* error) {
  NSString* sel = @(name.c_str());
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  auto arg = [&](NSUInteger i) -> id { return i < args.count ? args[i] : nil; };
  // If the weight is not found, fill in the error and bail out. Keep this apart from "return nil":
  // fontWithName not finding a font is a valid answer (JS gets null), while a wrong weight is the
  // caller's mistake.
  // The index is passed explicitly instead of hard-coding 1: with another selector the weight is
  // not necessarily in the same position.
  auto weight = [&](NSUInteger i, UIFontWeight* out) {
    if (FontWeightFromName(arg(i), out)) return true;
    *error = EnumError(@"weight", arg(i), NamesForFontWeight());
    return false;
  };

  // Registered domains are asked first (NacreRegisterDomain)
  {
    nacre::NativeObjectRef made;
    if (NacreDomainClassCallObject(className, sel, NacreArgs{args, &argPtrs}, &made,
                                   error)) {
      return made;
    }
  }
  // Session.fromPartition is in NacreWebSession.mm
  {
    nacre::NativeObjectRef made;
    if (WebSessionClassCall(className, sel, args, &made, error)) return made;
  }

  // Build a color from a spec. The spec has already been normalized by the JS-side parser
  if (className == "UIColor" && [sel isEqualToString:@"nacreFromSpec"]) {
    UIColor* color = ColorFromSpec(arg(0));
    if (color == nil) {
      *error = "cannot build a color from this specification";
      return {};
    }
    return {(void*)CFAutorelease(CFBridgingRetain(color)), "UIColor"};
  }

  // Batch activation/deactivation. Constraints arrive as "one object per argument" (argPtrs is a
  // flat array of handles anyway), so no separate channel is needed for array arguments.
  // Batching beats setting isActive = true one by one because the intermediate state never becomes
  // briefly unsatisfiable.
  if (className == "NSLayoutConstraint") {
    BOOL activate = [sel isEqualToString:@"activateConstraints:"];
    if (activate || [sel isEqualToString:@"deactivateConstraints:"]) {
      NSMutableArray<NSLayoutConstraint*>* list = [NSMutableArray array];
      // Every item in the array must be a constraint. Silently filtering out the ones that are not
      // would make activateConstraints([1, 2, 3]) do nothing and report nothing
      for (void* ptr : argPtrs) {
        id c = (__bridge id)ptr;
        if (![c isKindOfClass:NSLayoutConstraint.class]) {
          ObjectTypeError(activate ? "activateConstraints" : "deactivateConstraints",
                          "list of NSLayoutConstraint", false, error);
          return {};
        }
        [list addObject:c];
      }
      @try {
        if (activate) {
          [NSLayoutConstraint activateConstraints:list];
        } else {
          [NSLayoutConstraint deactivateConstraints:list];
        }
      } @catch (NSException* e) {
        *error = [NSString stringWithFormat:@"failed to activate constraint: %@", e.reason].UTF8String;
      }
      return {};
    }
  }

  // systemItem can only be given in init (there is no matching writable property), so it goes
  // through the class-method path.
  // target/action are left empty: the subscription channel takes them over when the first listener
  // is attached
  if (className == "UIBarButtonItem") {
    if ([sel isEqualToString:@"systemItemWithName:"]) {
      UIBarButtonSystemItem systemItem;
      if (!BarButtonSystemItemFromName(arg(0), &systemItem)) {
        *error = EnumError(@"systemItem", arg(0), NamesForBarButtonSystemItem());
        return {};
      }
      UIBarButtonItem* made =
          [[UIBarButtonItem alloc] initWithBarButtonSystemItem:systemItem
                                                        target:nil
                                                        action:nil];
      // Objects we alloc ourselves need CFAutorelease, otherwise ARC releases them at the end of
      // this statement and WrapNative's retain hits a dangling pointer. What UIKit's class methods
      // return is already in the autorelease pool, so a plain __bridge is fine for them
      return {(void*)CFAutorelease(CFBridgingRetain(made)), "UIBarButtonItem"};
    }
    if ([sel isEqualToString:@"flexibleSpaceItem"]) {
      return {NacreKeep([UIBarButtonItem flexibleSpaceItem]), "UIBarButtonItem"};
    }
    if ([sel isEqualToString:@"fixedSpaceItemOfWidth:"]) {
      return {NacreKeep([UIBarButtonItem
                  fixedSpaceItemOfWidth:NACRE_NUM(arg(0), sel)]),
              "UIBarButtonItem"};
    }
  }

  if (className == "UIButton" && [sel isEqualToString:@"buttonWithType:"]) {
    UIButtonType type;
    if (!ButtonTypeFromName(arg(0), &type)) {
      *error = EnumError(@"buttonType", arg(0), NamesForButtonType());
      return {};
    }
    return {NacreKeep([UIButton buttonWithType:type]), "UIButton"};
  }

  if (className == "UIFont") {
    UIFont* font = nil;
    if ([sel isEqualToString:@"systemFontOfSize:"]) {
      font = [UIFont systemFontOfSize:NACRE_NUM(arg(0), sel)];
    } else if ([sel isEqualToString:@"boldSystemFontOfSize:"]) {
      font = [UIFont boldSystemFontOfSize:NACRE_NUM(arg(0), sel)];
    } else if ([sel isEqualToString:@"italicSystemFontOfSize:"]) {
      font = [UIFont italicSystemFontOfSize:NACRE_NUM(arg(0), sel)];
    } else if ([sel isEqualToString:@"systemFontOfSize:weight:"]) {
      UIFontWeight w;
      if (!weight(1, &w)) return {};
      font = [UIFont systemFontOfSize:NACRE_NUM(arg(0), sel) weight:w];
    } else if ([sel isEqualToString:@"monospacedSystemFontOfSize:weight:"]) {
      UIFontWeight w;
      if (!weight(1, &w)) return {};
      font = [UIFont monospacedSystemFontOfSize:NACRE_NUM(arg(0), sel) weight:w];
    } else if ([sel isEqualToString:@"monospacedDigitSystemFontOfSize:weight:"]) {
      UIFontWeight w;
      if (!weight(1, &w)) return {};
      font = [UIFont monospacedDigitSystemFontOfSize:NACRE_NUM(arg(0), sel) weight:w];
    } else if ([sel isEqualToString:@"fontWithName:size:"]) {
      NSString* fontName = [arg(0) isKindOfClass:NSString.class] ? arg(0) : nil;
      if (fontName == nil) return {};
      font = [UIFont fontWithName:fontName size:NACRE_NUM(arg(1), sel)];
    } else if ([sel isEqualToString:@"preferredFontForTextStyle:"]) {
      UIFontTextStyle style = TextStyleFromName(arg(0));
      if (style == nil) {
        *error = EnumError(@"textStyle", arg(0), NamesForTextStyle());
        return {};
      }
      font = [UIFont preferredFontForTextStyle:style];
    }
    if (font == nil) return {};
    return {NacreKeep(font), "UIFont"};
  }

  // UIImage's four ways to get an image. Returning nil is a **valid answer** (the name does not
  // exist, the file cannot be read, the bytes cannot be decoded), so error is filled in only when
  // an argument has the wrong type.
  if (className == "UIImage") {
    UIImage* image = nil;
    NSString* text = [arg(0) isKindOfClass:NSString.class] ? arg(0) : nil;
    if ([sel isEqualToString:@"imageNamed:"]) {
      // Both Asset Catalogs and plain files in the bundle can match, and subdirectory paths are
      // accepted (measured: 'assets/logo' works, but there is no recursive search)
      if (text == nil) {
        *error = "imageNamed needs a string name";
        return {};
      }
      image = [UIImage imageNamed:text];
      // Animated images: find that file again by imageNamed's rules and read its frames
      image = NacreAttachFrames(image, NacreDataForNamedImage(text, image));
    } else if ([sel isEqualToString:@"systemImageNamed:"]) {
      if (text == nil) {
        *error = "systemImageNamed needs a string name";
        return {};
      }
      image = [UIImage systemImageNamed:text];
    } else if ([sel isEqualToString:@"imageWithContentsOfFile:"] ||
               [sel isEqualToString:@"imageWithContentsOfFile:maxPixelSize:"]) {
      if (text == nil) {
        *error = "imageWithContentsOfFile needs a string path";
        return {};
      }
      CGFloat maxPixelSize =
          [sel isEqualToString:@"imageWithContentsOfFile:maxPixelSize:"] ? NACRE_NUM(arg(1), sel)
                                                                         : 0;
      image = NacreImageFromFile(text, maxPixelSize);
    } else if ([sel isEqualToString:@"imageWithData:"] ||
               [sel isEqualToString:@"imageWithData:scale:"] ||
               [sel isEqualToString:@"imageWithData:scale:maxPixelSize:"]) {
      // The bytes come from a Blob and never enter the V8 heap: an image fetched with fetch goes
      // straight to the screen this way
      id source = argPtrs.empty() ? nil : (__bridge id)argPtrs[0];
      if (![source isKindOfClass:NacreBlob.class]) {
        *error = "imageWithData needs a Blob";
        return {};
      }
      NSData* data = ((NacreBlob*)source).data;
      CGFloat scale = 1.0;
      CGFloat maxPixelSize = 0;
      if ([sel isEqualToString:@"imageWithData:scale:"]) {
        scale = NACRE_NUM(arg(1), sel);
      } else if ([sel isEqualToString:@"imageWithData:scale:maxPixelSize:"]) {
        id scaleArg = arg(1);
        if (scaleArg != nil && ![scaleArg isKindOfClass:NSNull.class]) {
          scale = NACRE_NUM(scaleArg, sel);
        }
        maxPixelSize = NACRE_NUM(arg(2), sel);
      }
      image = NacreImageFromData(data, scale, maxPixelSize);
    }
    if (image == nil) return {};
    return {NacreKeep(image), "UIImage"};
  }

  // Timing functions. Two sources: the five built-in names, or four control points. There is no
  // `new`: JS gets one from these two class methods
  if (className == "CAMediaTimingFunction") {
    if ([sel isEqualToString:@"functionWithName:"]) {
      NSString* name = TimingFunctionNameFromName(arg(0));
      if (name == nil) {
        *error = EnumError(@"functionWithName", arg(0), NamesForTimingFunctionName());
        return {};
      }
      return {NacreKeep([CAMediaTimingFunction functionWithName:name]),
              "CAMediaTimingFunction"};
    }
    if ([sel isEqualToString:@"functionWithControlPoints:"]) {
      return {NacreKeep([CAMediaTimingFunction
                  functionWithControlPoints:NACRE_NUM(arg(0), sel)
                                           :NACRE_NUM(arg(1), sel)
                                           :NACRE_NUM(arg(2), sel)
                                           :NACRE_NUM(arg(3), sel)]),
              "CAMediaTimingFunction"};
    }
  }

  // Animations. keyPath is looked up in the table right here, so a mistake is reported on the spot
  // instead of when toValue is set
  if ([sel isEqualToString:@"animationWithKeyPath:"] &&
      (className == "CABasicAnimation" || className == "CAKeyframeAnimation" ||
       className == "CASpringAnimation")) {
    NacreAnimValueKind kind;
    if (!AnimValueKindForKeyPath(arg(0), &kind)) {
      *error = EnumError(@"keyPath", arg(0), NamesForAnimationKeyPath());
      return {};
    }
    if (className == "CAKeyframeAnimation") {
      return {NacreKeep([CAKeyframeAnimation animationWithKeyPath:arg(0)]),
              "CAKeyframeAnimation"};
    }
    if (className == "CASpringAnimation") {
      return {NacreKeep([CASpringAnimation animationWithKeyPath:arg(0)]),
              "CASpringAnimation"};
    }
    return {NacreKeep([CABasicAnimation animationWithKeyPath:arg(0)]),
            "CABasicAnimation"};
  }

  if (className == "CATransaction" && [sel isEqualToString:@"animationTimingFunction"]) {
    CAMediaTimingFunction* fn = [CATransaction animationTimingFunction];
    if (fn == nil) return {nullptr, "CAMediaTimingFunction"};
    return {NacreKeep(fn), "CAMediaTimingFunction"};
  }

  // Class factories for paths. Angles are in radians; UIKit's y axis points down, so 0 is due right
  // and increasing angles go clockwise.
  // bezierPathWithCGPath: is not accepted: CGPathRef has no wrapper yet and, like CGColorRef, needs
  // its own decision.
  if (className == "UIBezierPath") {
    if ([sel isEqualToString:@"bezierPathWithRect:"]) {
      return {NacreKeep([UIBezierPath bezierPathWithRect:JSONToRect(arg(0))]),
              "UIBezierPath"};
    }
    if ([sel isEqualToString:@"bezierPathWithOvalInRect:"]) {
      return {NacreKeep([UIBezierPath bezierPathWithOvalInRect:JSONToRect(arg(0))]),
              "UIBezierPath"};
    }
    if ([sel isEqualToString:@"bezierPathWithRoundedRect:cornerRadius:"]) {
      return {NacreKeep([UIBezierPath bezierPathWithRoundedRect:JSONToRect(arg(0))
                                                         cornerRadius:NACRE_NUM(arg(1), sel)]),
              "UIBezierPath"};
    }
    if ([sel isEqualToString:@"bezierPathWithRoundedRect:byRoundingCorners:cornerRadii:"]) {
      UIRectCorner corners;
      id bad = nil;
      if (!RectCornerFromNames(arg(1), &corners, &bad)) {
        *error = bad != nil
                     ? EnumError(@"byRoundingCorners", bad, NamesForRectCorner())
                     : [NSString stringWithFormat:
                           @"byRoundingCorners needs an array of names; expected any of: %@",
                           NamesForRectCorner()].UTF8String;
        return {};
      }
      return {NacreKeep([UIBezierPath bezierPathWithRoundedRect:JSONToRect(arg(0))
                                                    byRoundingCorners:corners
                                                          cornerRadii:JSONToSize(arg(2))]),
              "UIBezierPath"};
    }
    if ([sel isEqualToString:@"bezierPathWithArcCenter:radius:startAngle:endAngle:clockwise:"]) {
      return {NacreKeep([UIBezierPath bezierPathWithArcCenter:JSONToPoint(arg(0))
                                                             radius:NACRE_NUM(arg(1), sel)
                                                         startAngle:NACRE_NUM(arg(2), sel)
                                                           endAngle:NACRE_NUM(arg(3), sel)
                                                          clockwise:NACRE_BOOL(arg(4), sel)]),
              "UIBezierPath"};
    }
  }
  return {};
}

// Construction initiated by JS.
// ARC releases local variables when this function returns, but the caller only retains after the
// return; in that instant the object would be gone. CFAutorelease hands it to the autorelease pool
// of the current run loop turn, keeping it alive until the caller retains it.
nacre::NativeObjectRef ConstructNative(const std::string& className,
                                       const std::string& argsJSON,
                                       const std::vector<void*>& args,
                                       std::string* error) {
  // Scalar arguments are in argsJSON and objects in args at the same index, the same rule as the
  // method channel.
  // Only a few classes use it for now (see where scalar is taken below); the rest ignore it
  id decodedArgs = DecodeJSON(argsJSON);
  NSArray* values = [decodedArgs isKindOfClass:NSArray.class] ? decodedArgs : @[];
  auto scalar = [&](NSUInteger i) -> id { return i < values.count ? values[i] : nil; };
  // Registered domains are asked first (NacreRegisterDomain). Newly bound classes all go that way;
  // the chain below predates the registration mechanism
  {
    nacre::NativeObjectRef made;
    if (NacreDomainConstruct(className, NacreArgs{values, &args}, &made, error)) {
      return made;
    }
  }
  id object = nil;
  if (className == "UIWindow") {
    id scene = args.empty() ? nil : (__bridge id)args[0];
    if (![scene isKindOfClass:UIWindowScene.class]) return {};
    object = [[UIWindow alloc] initWithWindowScene:(UIWindowScene*)scene];
  } else if (className == "UIViewController") {
    object = [[UIViewController alloc] init];
  } else if (className == "UIView") {
    object = [[UIView alloc] init];
  } else if (className == "UITextField") {
    object = [[UITextField alloc] init];
  } else if (className == "UILabel") {
    object = [[UILabel alloc] init];
  } else if (className == "UIImageView") {
    object = [[UIImageView alloc] init];
  } else if (className == "UIButton") {
    object = [[UIButton alloc] init];
  } else if (className == "UIControl") {
    object = [[UIControl alloc] init];
  } else if (className == "UIBarButtonItem") {
    // Three flavors: { title }, { systemItem }, { customView }. target/action are not wired here
    // but left to the subscription channel (see setSubscription:): the JS side always goes through
    // addEventListener
    id first = args.empty() ? nil : (__bridge id)args[0];
    if ([first isKindOfClass:UIView.class]) {
      object = [[UIBarButtonItem alloc] initWithCustomView:(UIView*)first];
    } else {
      object = [[UIBarButtonItem alloc] init];
    }
  } else if (className == "UITabBarController") {
    object = [[UITabBarController alloc] init];
  } else if (className == "UITabBarItem") {
    object = [[UITabBarItem alloc] init];
  } else if (className == "UINavigationController") {
    id root = args.empty() ? nil : (__bridge id)args[0];
    if ([root isKindOfClass:UIViewController.class]) {
      // Same as above: if the root page is currently some window's root, UIKit throws. The
      // constructor channel has no error out-parameter, so all we can do is catch it and return
      // nothing; the JS side throws because it gets no handle
      @try {
        object = [[UINavigationController alloc] initWithRootViewController:root];
      } @catch (NSException* e) {
        object = nil;
      }
    } else {
      object = [[UINavigationController alloc] init];
    }
  } else if (className == "UIScrollView") {
    object = [[UIScrollView alloc] init];
  } else if (className == "UIStackView") {
    // initWithArrangedSubviews:'s array arrives as "one handle per argument", like
    // activateConstraints:, so no separate channel is needed for array arguments
    NSMutableArray<UIView*>* views = [NSMutableArray array];
    for (void* ptr : args) {
      id v = (__bridge id)ptr;
      if ([v isKindOfClass:UIView.class]) [views addObject:v];
    }
    object = [[UIStackView alloc] initWithArrangedSubviews:views];
  } else if (className == "UILayoutGuide") {
    object = [[UILayoutGuide alloc] init];
  } else if (className == "CALayer") {
    object = [CALayer layer];
  } else if (className == "CAGradientLayer") {
    object = [CAGradientLayer layer];
  } else if (className == "CAShapeLayer") {
    object = [CAShapeLayer layer];
  } else if (className == "UIBezierPath") {
    object = [UIBezierPath bezierPath];
  } else if (className == "CABasicAnimation") {
    object = [CABasicAnimation animation];
  } else if (className == "CAKeyframeAnimation") {
    object = [CAKeyframeAnimation animation];
  } else if (className == "CASpringAnimation") {
    object = [CASpringAnimation animation];
  } else if (className == "CAAnimationGroup") {
    object = [CAAnimationGroup animation];
  } else if (className == "WebSocket") {
    // The first class to use argsJSON: url is a string, options is a dictionary
    return WebSocketConstruct(scalar(0), scalar(1));
  } else if (className == "WebView") {
    return WebViewConstruct(scalar(0));
  } else if (className == "CADisplayLink") {
    // ObjC only has +displayLinkWithTarget:selector:, and target / selector have no counterpart in
    // JS, so the runtime acts as the target itself, the same approach as control events.
    // The link holds the target strongly and the trampoline only holds the link weakly, so there is
    // no cycle
    NacreDisplayLinkTarget* hop = [NacreDisplayLinkTarget new];
    CADisplayLink* link = [CADisplayLink displayLinkWithTarget:hop
                                                      selector:@selector(tick:)];
    hop.link = link;
    objc_setAssociatedObject(link, kNacreDisplayLinkTargetKey, hop,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    object = link;
  }
  if (object == nil) return {};
  return {(void*)CFAutorelease(CFBridgingRetain(object)), className};
}

}  // namespace nacre_bridge
