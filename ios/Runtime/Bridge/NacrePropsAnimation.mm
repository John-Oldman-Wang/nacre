// Animation properties: CAAnimation's timing and curve, CAPropertyAnimation's keyPath,
// CABasicAnimation's three values.
//
// The most unusual thing about this domain is that fromValue / toValue / byValue are id in ObjC:
// **what type goes in depends on keyPath**. The table can only live in the native layer, for the
// same reason as enums: only here are the facts known, and a failed lookup can be reported on the
// spot with the valid values listed, instead of silently doing nothing.
#import "NacreBridge.h"

namespace nacre_bridge {

// keyPath -> the type of this property's value.
//
// Covers the animatable properties we already expose. **frame is not included**: in CA it is
// derived from position / bounds / transform, and Apple says explicitly not to animate it.
// **isHidden is not included**: animating a boolean is meaningless.
// The two arrays locations / colors are not included yet either; they need another kind, "array of
// X".
static NSDictionary<NSString*, NSNumber*>* AnimKeyPathTable(void) {
  static NSDictionary<NSString*, NSNumber*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    table = @{
      // CALayer
      @"opacity": @(NacreAnimValueNumber),
      @"cornerRadius": @(NacreAnimValueNumber),
      @"borderWidth": @(NacreAnimValueNumber),
      @"shadowOpacity": @(NacreAnimValueNumber),
      @"shadowRadius": @(NacreAnimValueNumber),
      @"zPosition": @(NacreAnimValueNumber),
      @"position": @(NacreAnimValuePoint),
      // 3D transforms. The whole matrix, or one component of it (CA's "transform field paths":
      // rotation and scale are radians and factors, translation is points, translation as a whole
      // is a CGSize)
      @"transform": @(NacreAnimValueTransform3D),
      @"sublayerTransform": @(NacreAnimValueTransform3D),
      @"transform.rotation": @(NacreAnimValueNumber),
      @"transform.rotation.x": @(NacreAnimValueNumber),
      @"transform.rotation.y": @(NacreAnimValueNumber),
      @"transform.rotation.z": @(NacreAnimValueNumber),
      @"transform.scale": @(NacreAnimValueNumber),
      @"transform.scale.x": @(NacreAnimValueNumber),
      @"transform.scale.y": @(NacreAnimValueNumber),
      @"transform.scale.z": @(NacreAnimValueNumber),
      @"transform.translation": @(NacreAnimValueSize),
      @"transform.translation.x": @(NacreAnimValueNumber),
      @"transform.translation.y": @(NacreAnimValueNumber),
      @"transform.translation.z": @(NacreAnimValueNumber),
      @"bounds": @(NacreAnimValueRect),
      @"shadowOffset": @(NacreAnimValueSize),
      @"backgroundColor": @(NacreAnimValueColor),
      @"borderColor": @(NacreAnimValueColor),
      @"shadowColor": @(NacreAnimValueColor),
      // The layer's contents. Frame-by-frame animation is its discrete keyframes
      @"contents": @(NacreAnimValueImage),
      // CAShapeLayer
      @"lineWidth": @(NacreAnimValueNumber),
      @"miterLimit": @(NacreAnimValueNumber),
      @"strokeStart": @(NacreAnimValueNumber),
      @"strokeEnd": @(NacreAnimValueNumber),
      @"lineDashPhase": @(NacreAnimValueNumber),
      @"fillColor": @(NacreAnimValueColor),
      @"strokeColor": @(NacreAnimValueColor),
      @"path": @(NacreAnimValuePath),
      // CAGradientLayer
      @"startPoint": @(NacreAnimValuePoint),
      @"endPoint": @(NacreAnimValuePoint),
    };
  });
  return table;
}

// The kinds whose values are objects (object channel); the rest go through the scalar channel
static BOOL AnimValueKindIsObject(NacreAnimValueKind kind) {
  return kind == NacreAnimValueColor || kind == NacreAnimValuePath ||
         kind == NacreAnimValueImage;
}

BOOL AnimValueKindForKeyPath(NSString* keyPath, NacreAnimValueKind* out) {
  if (![keyPath isKindOfClass:NSString.class]) return NO;
  NSNumber* kind = AnimKeyPathTable()[keyPath];
  if (kind == nil) return NO;
  *out = (NacreAnimValueKind)kind.integerValue;
  return YES;
}

NSString* NamesForAnimationKeyPath(void) {
  NSArray<NSString*>* keys =
      [AnimKeyPathTable().allKeys sortedArrayUsingSelector:@selector(compare:)];
  return [keys componentsJoinedByString:@" / "];
}

// Wrap a scalar value (a number or a struct) into what CA needs according to keyPath's type.
// If it cannot be recognized, fill in error: a write that fails without an error is exactly the
// kind of bug this project keeps eliminating.
static id AnimValueFromJSON(CAPropertyAnimation* anim, NSString* what, id value,
                            std::string* error) {
  if (value == nil || value == NSNull.null) return nil;
  NacreAnimValueKind kind;
  if (!AnimValueKindForKeyPath(anim.keyPath, &kind)) {
    *error = anim.keyPath == nil
                 ? [NSString stringWithFormat:
                       @"set keyPath before %@; the value's type depends on it", what]
                       .UTF8String
                 : [NSString stringWithFormat:
                       @"keyPath \"%@\" cannot be animated; expected one of: %@",
                       anim.keyPath, NamesForAnimationKeyPath()].UTF8String;
    return nil;
  }
  switch (kind) {
    case NacreAnimValueNumber:
      if (![value isKindOfClass:NSNumber.class]) break;
      return value;
    case NacreAnimValuePoint:
      if (![value isKindOfClass:NSDictionary.class]) break;
      return [NSValue valueWithCGPoint:JSONToPoint(value)];
    case NacreAnimValueSize:
      if (![value isKindOfClass:NSDictionary.class]) break;
      return [NSValue valueWithCGSize:JSONToSize(value)];
    case NacreAnimValueRect:
      if (![value isKindOfClass:NSDictionary.class]) break;
      return [NSValue valueWithCGRect:JSONToRect(value)];
    case NacreAnimValueTransform3D:
      if (![value isKindOfClass:NSDictionary.class]) break;
      return [NSValue valueWithCATransform3D:JSONToTransform3D(value)];
    case NacreAnimValueColor:
      *error = [NSString stringWithFormat:@"%@ for keyPath \"%@\" needs a color",
                                          what, anim.keyPath].UTF8String;
      return nil;
    case NacreAnimValuePath:
      *error = [NSString stringWithFormat:@"%@ for keyPath \"%@\" needs a UIBezierPath",
                                          what, anim.keyPath].UTF8String;
      return nil;
    case NacreAnimValueImage:
      *error = [NSString stringWithFormat:@"%@ for keyPath \"%@\" needs a UIImage",
                                          what, anim.keyPath].UTF8String;
      return nil;
  }
  *error = [NSString stringWithFormat:@"%@ does not fit keyPath \"%@\"",
                                      what, anim.keyPath].UTF8String;
  return nil;
}

// The reverse: what CA stores, back to JSON. Object types (colors, paths) give nil here and are
// taken over by the object channel; the JS side asks the object channel first, then this one
static id AnimValueToJSON(id value) {
  if (value == nil) return nil;
  if ([value isKindOfClass:NSNumber.class]) return value;
  if ([value isKindOfClass:NSValue.class]) {
    NSValue* v = (NSValue*)value;
    const char* type = v.objCType;
    if (strcmp(type, @encode(CGPoint)) == 0) return PointToJSON(v.CGPointValue);
    if (strcmp(type, @encode(CGSize)) == 0) return SizeToJSON(v.CGSizeValue);
    if (strcmp(type, @encode(CGRect)) == 0) return RectToJSON(v.CGRectValue);
    if (strcmp(type, @encode(CATransform3D)) == 0) return Transform3DToJSON(v.CATransform3DValue);
  }
  return nil;
}

// "A list of numbers, or null". keyTimes and the three spline parameters all have this shape, like
// locations / lineDashPattern: nil is not an empty array
static BOOL NumberArrayOrNull(id value, NSString* what, NSArray** out,
                              std::string* error) {
  if (value == nil || value == NSNull.null) {
    *out = nil;
    return YES;
  }
  if (![value isKindOfClass:NSArray.class]) {
    *error = [NSString stringWithFormat:
                  @"%@ needs an array of numbers, or null", what].UTF8String;
    return NO;
  }
  for (id n in (NSArray*)value) {
    if (![n isKindOfClass:NSNumber.class]) {
      *error = [NSString stringWithFormat:
                    @"%@ needs an array of numbers, or null", what].UTF8String;
      return NO;
    }
  }
  *out = value;
  return YES;
}

// A list of keyframe values. Each is wrapped once according to keyPath's type; if one is wrong the
// whole list is not written, the same rule as colors: never write half of it
static BOOL AnimValuesFromJSON(CAPropertyAnimation* anim, id value,
                               NSArray** out, std::string* error) {
  if (value == nil || value == NSNull.null) {
    *out = nil;
    return YES;
  }
  if (![value isKindOfClass:NSArray.class]) {
    *error = "values needs an array, or null";
    return NO;
  }
  NSMutableArray* list = [NSMutableArray array];
  for (id item in (NSArray*)value) {
    std::string local;
    id boxed = AnimValueFromJSON(anim, @"values", item, &local);
    if (!local.empty()) {
      *error = local;
      return NO;
    }
    [list addObject:boxed ?: NSNull.null];
  }
  *out = list;
  return YES;
}

// CADisplayLink. Time is **in seconds**, as in ObjC: the low-level layer follows native, and a
// future upper-layer requestAnimationFrame will switch to milliseconds.
id ReadDisplayLinkProperty(id object, NSString* key) {
  if (![object isKindOfClass:CADisplayLink.class]) return nil;
  CADisplayLink* link = (CADisplayLink*)object;
  if ([key isEqualToString:@"timestamp"]) return @(link.timestamp);
  if ([key isEqualToString:@"duration"]) return @(link.duration);
  if ([key isEqualToString:@"targetTimestamp"]) return @(link.targetTimestamp);
  if ([key isEqualToString:@"isPaused"]) return @(link.isPaused);
  if ([key isEqualToString:@"preferredFrameRateRange"]) {
    return FrameRateRangeToJSON(link.preferredFrameRateRange);
  }
  return nil;
}

BOOL WriteDisplayLinkProperty(id object, NSString* key, id value, std::string* error) {
  if (![object isKindOfClass:CADisplayLink.class]) return NO;
  CADisplayLink* link = (CADisplayLink*)object;
  if ([key isEqualToString:@"isPaused"]) {
    link.paused = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"preferredFrameRateRange"]) {
    link.preferredFrameRateRange = JSONToFrameRateRange(value);
    return YES;
  }
  return NO;
}

id ReadAnimationProperty(id object, NSString* key) {
  // Subclasses first
  if ([object isKindOfClass:CASpringAnimation.class]) {
    CASpringAnimation* spring = (CASpringAnimation*)object;
    if ([key isEqualToString:@"mass"]) return @(spring.mass);
    if ([key isEqualToString:@"stiffness"]) return @(spring.stiffness);
    if ([key isEqualToString:@"damping"]) return @(spring.damping);
    if ([key isEqualToString:@"initialVelocity"]) return @(spring.initialVelocity);
    if ([key isEqualToString:@"allowsOverdamping"]) return @(spring.allowsOverdamping);
    // Three read-only ones: computed by the system from the current parameters
    if ([key isEqualToString:@"settlingDuration"]) return @(spring.settlingDuration);
    if ([key isEqualToString:@"perceptualDuration"]) return @(spring.perceptualDuration);
    if ([key isEqualToString:@"bounce"]) return @(spring.bounce);
  }
  if ([object isKindOfClass:CAKeyframeAnimation.class]) {
    CAKeyframeAnimation* frames = (CAKeyframeAnimation*)object;
    if ([key isEqualToString:@"values"]) {
      // The object kinds (colors, paths) give nil here and are taken over by the object-array
      // channel
      NacreAnimValueKind kind;
      if (!AnimValueKindForKeyPath(frames.keyPath, &kind)) return nil;
      if (AnimValueKindIsObject(kind)) return nil;
      if (frames.values == nil) return NSNull.null;
      NSMutableArray* out = [NSMutableArray array];
      for (id item in frames.values) [out addObject:AnimValueToJSON(item) ?: NSNull.null];
      return out;
    }
    if ([key isEqualToString:@"keyTimes"]) return frames.keyTimes ?: (id)NSNull.null;
    if ([key isEqualToString:@"calculationMode"]) {
      return NameForCalculationMode(frames.calculationMode);
    }
    if ([key isEqualToString:@"rotationMode"]) {
      return frames.rotationMode == nil ? (id)NSNull.null
                                        : NameForRotationMode(frames.rotationMode);
    }
    if ([key isEqualToString:@"tensionValues"]) return frames.tensionValues ?: (id)NSNull.null;
    if ([key isEqualToString:@"continuityValues"]) {
      return frames.continuityValues ?: (id)NSNull.null;
    }
    if ([key isEqualToString:@"biasValues"]) return frames.biasValues ?: (id)NSNull.null;
  }
  if ([object isKindOfClass:CABasicAnimation.class]) {
    CABasicAnimation* basic = (CABasicAnimation*)object;
    if ([key isEqualToString:@"fromValue"]) return AnimValueToJSON(basic.fromValue);
    if ([key isEqualToString:@"toValue"]) return AnimValueToJSON(basic.toValue);
    if ([key isEqualToString:@"byValue"]) return AnimValueToJSON(basic.byValue);
  }
  if ([object isKindOfClass:CAPropertyAnimation.class]) {
    CAPropertyAnimation* prop = (CAPropertyAnimation*)object;
    if ([key isEqualToString:@"keyPath"]) return prop.keyPath ?: (id)NSNull.null;
  }
  if ([object isKindOfClass:CAAnimation.class]) {
    CAAnimation* anim = (CAAnimation*)object;
    if ([key isEqualToString:@"duration"]) return @(anim.duration);
    if ([key isEqualToString:@"beginTime"]) return @(anim.beginTime);
    if ([key isEqualToString:@"speed"]) return @(anim.speed);
    if ([key isEqualToString:@"timeOffset"]) return @(anim.timeOffset);
    // JSON has no Infinity (JSON.stringify gives null), so infinity is the string 'infinity' on the
    // bridge. The JS side turns it back into Infinity, still of type number
    if ([key isEqualToString:@"repeatCount"]) {
      return isinf(anim.repeatCount) ? (id)@"infinity" : @(anim.repeatCount);
    }
    if ([key isEqualToString:@"repeatDuration"]) {
      return isinf(anim.repeatDuration) ? (id)@"infinity" : @(anim.repeatDuration);
    }
    if ([key isEqualToString:@"autoreverses"]) return @(anim.autoreverses);
    if ([key isEqualToString:@"fillMode"]) return NameForFillMode(anim.fillMode);
    if ([key isEqualToString:@"removedOnCompletion"]) return @(anim.removedOnCompletion);
  }
  return nil;
}

BOOL WriteAnimationProperty(id object, NSString* key, id value, std::string* error) {
  // Subclasses first
  if ([object isKindOfClass:CASpringAnimation.class]) {
    CASpringAnimation* spring = (CASpringAnimation*)object;
    if ([key isEqualToString:@"mass"]) { spring.mass = NACRE_NUM(value, key); return YES; }
    if ([key isEqualToString:@"stiffness"]) {
      spring.stiffness = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"damping"]) { spring.damping = NACRE_NUM(value, key); return YES; }
    if ([key isEqualToString:@"initialVelocity"]) {
      spring.initialVelocity = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"allowsOverdamping"]) {
      spring.allowsOverdamping = NACRE_BOOL(value, key);
      return YES;
    }
  }
  if ([object isKindOfClass:CAKeyframeAnimation.class]) {
    CAKeyframeAnimation* frames = (CAKeyframeAnimation*)object;
    if ([key isEqualToString:@"values"]) {
      NSArray* list = nil;
      if (!AnimValuesFromJSON(frames, value, &list, error)) return YES;
      frames.values = list;
      return YES;
    }
    if ([key isEqualToString:@"keyTimes"]) {
      NSArray* list = nil;
      if (!NumberArrayOrNull(value, @"keyTimes", &list, error)) return YES;
      frames.keyTimes = list;
      return YES;
    }
    if ([key isEqualToString:@"tensionValues"]) {
      NSArray* list = nil;
      if (!NumberArrayOrNull(value, @"tensionValues", &list, error)) return YES;
      frames.tensionValues = list;
      return YES;
    }
    if ([key isEqualToString:@"continuityValues"]) {
      NSArray* list = nil;
      if (!NumberArrayOrNull(value, @"continuityValues", &list, error)) return YES;
      frames.continuityValues = list;
      return YES;
    }
    if ([key isEqualToString:@"biasValues"]) {
      NSArray* list = nil;
      if (!NumberArrayOrNull(value, @"biasValues", &list, error)) return YES;
      frames.biasValues = list;
      return YES;
    }
    if ([key isEqualToString:@"calculationMode"]) {
      NSString* mode = CalculationModeFromName(value);
      if (mode == nil) {
        *error = EnumError(@"calculationMode", value, NamesForCalculationMode());
        return YES;
      }
      frames.calculationMode = mode;
      return YES;
    }
    if ([key isEqualToString:@"rotationMode"]) {
      // null is valid and is the default: do not rotate along the path
      if (value == nil || value == NSNull.null) {
        frames.rotationMode = nil;
        return YES;
      }
      NSString* mode = RotationModeFromName(value);
      if (mode == nil) {
        *error = EnumError(@"rotationMode", value, NamesForRotationMode());
        return YES;
      }
      frames.rotationMode = mode;
      return YES;
    }
  }
  if ([object isKindOfClass:CABasicAnimation.class]) {
    CABasicAnimation* basic = (CABasicAnimation*)object;
    // The three branches are written out, not merged: check-api.sh recognizes the @"..." names with
    // a regex, and folding them into a loop would hide them (measured: it immediately missed
    // byValue)
    if ([key isEqualToString:@"fromValue"]) {
      std::string local;
      id boxed = AnimValueFromJSON(basic, @"fromValue", value, &local);
      if (!local.empty()) { *error = local; return YES; }
      basic.fromValue = boxed;
      return YES;
    }
    if ([key isEqualToString:@"toValue"]) {
      std::string local;
      id boxed = AnimValueFromJSON(basic, @"toValue", value, &local);
      if (!local.empty()) { *error = local; return YES; }
      basic.toValue = boxed;
      return YES;
    }
    if ([key isEqualToString:@"byValue"]) {
      std::string local;
      id boxed = AnimValueFromJSON(basic, @"byValue", value, &local);
      if (!local.empty()) { *error = local; return YES; }
      basic.byValue = boxed;
      return YES;
    }
  }
  if ([object isKindOfClass:CAPropertyAnimation.class]) {
    CAPropertyAnimation* prop = (CAPropertyAnimation*)object;
    if ([key isEqualToString:@"keyPath"]) {
      if (value == nil || value == NSNull.null) {
        prop.keyPath = nil;
        return YES;
      }
      NacreAnimValueKind kind;
      if (!AnimValueKindForKeyPath(value, &kind)) {
        *error = EnumError(@"keyPath", value, NamesForAnimationKeyPath());
        return YES;
      }
      prop.keyPath = value;
      return YES;
    }
  }
  if ([object isKindOfClass:CAAnimation.class]) {
    CAAnimation* anim = (CAAnimation*)object;
    if ([key isEqualToString:@"duration"]) { anim.duration = NACRE_NUM(value, key); return YES; }
    if ([key isEqualToString:@"beginTime"]) { anim.beginTime = NACRE_NUM(value, key); return YES; }
    if ([key isEqualToString:@"speed"]) { anim.speed = NACRE_NUM(value, key); return YES; }
    if ([key isEqualToString:@"timeOffset"]) { anim.timeOffset = NACRE_NUM(value, key); return YES; }
    if ([key isEqualToString:@"repeatCount"]) {
      anim.repeatCount = [value isEqual:@"infinity"] ? HUGE_VALF : NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"repeatDuration"]) {
      anim.repeatDuration = [value isEqual:@"infinity"] ? HUGE_VAL : NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"autoreverses"]) { anim.autoreverses = NACRE_BOOL(value, key); return YES; }
    if ([key isEqualToString:@"removedOnCompletion"]) {
      anim.removedOnCompletion = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"fillMode"]) {
      NSString* mode = FillModeFromName(value);
      if (mode == nil) {
        *error = EnumError(@"fillMode", value, NamesForFillMode());
        return YES;
      }
      anim.fillMode = mode;
      return YES;
    }
  }
  return NO;
}

nacre::NativeObjectRef ReadAnimationObjectProperty(id object, const std::string& name) {
  // Match the name first, then the type: names other than these three (timingFunction) must be able
  // to fall through. Checking keyPath first and returning {} when it is not found would make
  // timingFunction unreadable for scalar animations such as opacity
  if ([object isKindOfClass:CABasicAnimation.class] &&
      (name == "fromValue" || name == "toValue" || name == "byValue")) {
    CABasicAnimation* basic = (CABasicAnimation*)object;
    NacreAnimValueKind kind;
    if (!AnimValueKindForKeyPath(basic.keyPath, &kind)) return {};
    if (!AnimValueKindIsObject(kind)) return {};
    id value = nil;
    if (name == "fromValue") value = basic.fromValue;
    else if (name == "toValue") value = basic.toValue;
    else value = basic.byValue;
    if (kind == NacreAnimValueColor) {
      if (value == nil) return {nullptr, "UIColor"};
      return {NacreKeep([UIColor colorWithCGColor:(__bridge CGColorRef)value]),
              "UIColor"};
    }
    if (kind == NacreAnimValueImage) {
      if (value == nil) return {nullptr, "UIImage"};
      return {NacreKeep([UIImage imageWithCGImage:(__bridge CGImageRef)value]), "UIImage"};
    }
    if (value == nil) return {nullptr, "UIBezierPath"};
    return {NacreKeep([UIBezierPath bezierPathWithCGPath:(__bridge CGPathRef)value]),
            "UIBezierPath"};
  }
  if ([object isKindOfClass:CAKeyframeAnimation.class] && name == "path") {
    CGPathRef cg = ((CAKeyframeAnimation*)object).path;
    if (cg == NULL) return {nullptr, "UIBezierPath"};
    // Like CAShapeLayer.path, a new wrapper is made each time, so the JS side keeps a mirror too
    return {NacreKeep([UIBezierPath bezierPathWithCGPath:cg]), "UIBezierPath"};
  }
  if ([object isKindOfClass:CAAnimation.class] && name == "timingFunction") {
    CAMediaTimingFunction* fn = ((CAAnimation*)object).timingFunction;
    if (fn == nil) return {nullptr, "CAMediaTimingFunction"};
    return {NacreKeep(fn), "CAMediaTimingFunction"};
  }
  return {};
}

void WriteAnimationObjectProperty(id object, const std::string& name, id value,
                                  std::string* error) {
  if ([object isKindOfClass:CAKeyframeAnimation.class] && name == "path") {
    // What is taken is the CGPath. Once path is given, values has no effect (the header says so)
    UIBezierPath* p = NACRE_OBJECT_OR_NIL(value, UIBezierPath, name);
    ((CAKeyframeAnimation*)object).path = p.CGPath;
    return;
  }
  if ([object isKindOfClass:CAAnimation.class] && name == "timingFunction") {
    ((CAAnimation*)object).timingFunction =
        NACRE_OBJECT_OR_NIL(value, CAMediaTimingFunction, name);
    return;
  }
  if (![object isKindOfClass:CABasicAnimation.class]) return;
  CABasicAnimation* basic = (CABasicAnimation*)object;
  id boxed = nil;
  if ([value isKindOfClass:UIColor.class]) {
    boxed = (__bridge id)((UIColor*)value).CGColor;
  } else if ([value isKindOfClass:UIBezierPath.class]) {
    boxed = (__bridge id)((UIBezierPath*)value).CGPath;
  } else if ([value isKindOfClass:UIImage.class]) {
    // An image without a bitmap (an SF Symbol) has no CGImage and falls through to the error below
    boxed = (__bridge id)((UIImage*)value).CGImage;
  }
  if (value != nil && boxed == nil &&
      (name == "fromValue" || name == "toValue" || name == "byValue")) {
    ObjectTypeError(name, "UIColor, a UIBezierPath or a bitmap UIImage", true, error);
    return;
  }
  if (name == "fromValue") basic.fromValue = boxed;
  else if (name == "toValue") basic.toValue = boxed;
  else if (name == "byValue") basic.byValue = boxed;
}

void ReadAnimationObjectArray(id object, const std::string& name,
                              std::vector<nacre::NativeObjectRef>& refs) {
  if ([object isKindOfClass:CAKeyframeAnimation.class]) {
    CAKeyframeAnimation* frames = (CAKeyframeAnimation*)object;
    if (name == "values") {
      NacreAnimValueKind kind;
      if (!AnimValueKindForKeyPath(frames.keyPath, &kind)) return;
      if (kind == NacreAnimValueColor) {
        for (id item in frames.values) {
          refs.push_back({NacreKeep([UIColor colorWithCGColor:(__bridge CGColorRef)item]),
                          "UIColor"});
        }
      } else if (kind == NacreAnimValuePath) {
        for (id item in frames.values) {
          refs.push_back({NacreKeep([UIBezierPath
                              bezierPathWithCGPath:(__bridge CGPathRef)item]),
                          "UIBezierPath"});
        }
      } else if (kind == NacreAnimValueImage) {
        for (id item in frames.values) {
          refs.push_back({NacreKeep([UIImage imageWithCGImage:(__bridge CGImageRef)item]),
                          "UIImage"});
        }
      }
      return;
    }
    if (name == "timingFunctions") {
      for (CAMediaTimingFunction* fn in frames.timingFunctions) {
        refs.push_back({NacreKeep(fn), "CAMediaTimingFunction"});
      }
      return;
    }
  }
  if ([object isKindOfClass:CAAnimationGroup.class] && name == "animations") {
    for (CAAnimation* a in ((CAAnimationGroup*)object).animations) {
      refs.push_back({NacreKeep(a), AnimationClassName(a)});
    }
  }
}

BOOL WriteAnimationObjectArray(id object, const std::string& name,
                               const std::vector<void*>& values, std::string* error) {
  if ([object isKindOfClass:CAKeyframeAnimation.class]) {
    CAKeyframeAnimation* frames = (CAKeyframeAnimation*)object;
    if (name == "values") {
      NacreAnimValueKind kind;
      if (!AnimValueKindForKeyPath(frames.keyPath, &kind)) {
        *error = frames.keyPath == nil
                     ? "set keyPath before values; the value's type depends on it"
                     : "this keyPath cannot be animated";
        return YES;
      }
      NSMutableArray* list = [NSMutableArray array];
      for (void* ptr : values) {
        id v = (__bridge id)ptr;
        if (kind == NacreAnimValueColor && [v isKindOfClass:UIColor.class]) {
          [list addObject:(__bridge id)((UIColor*)v).CGColor];
        } else if (kind == NacreAnimValuePath && [v isKindOfClass:UIBezierPath.class]) {
          [list addObject:(__bridge id)((UIBezierPath*)v).CGPath];
        } else if (kind == NacreAnimValueImage && [v isKindOfClass:UIImage.class] &&
                   ((UIImage*)v).CGImage != NULL) {
          [list addObject:(__bridge id)((UIImage*)v).CGImage];
        } else {
          *error = "values does not fit this keyPath";
          return YES;
        }
      }
      frames.values = list;
      return YES;
    }
    if (name == "timingFunctions") {
      NSMutableArray* list = [NSMutableArray array];
      for (void* ptr : values) {
        id v = (__bridge id)ptr;
        if (![v isKindOfClass:CAMediaTimingFunction.class]) {
          *error = "timingFunctions needs an array of CAMediaTimingFunction";
          return YES;
        }
        [list addObject:v];
      }
      frames.timingFunctions = list;
      return YES;
    }
  }
  if ([object isKindOfClass:CAAnimationGroup.class] && name == "animations") {
    NSMutableArray* list = [NSMutableArray array];
    for (void* ptr : values) {
      id v = (__bridge id)ptr;
      if (![v isKindOfClass:CAAnimation.class]) {
        *error = "animations needs an array of CAAnimation";
        return YES;
      }
      [list addObject:v];
    }
    ((CAAnimationGroup*)object).animations = list;
    return YES;
  }
  return NO;
}

}  // namespace nacre_bridge
