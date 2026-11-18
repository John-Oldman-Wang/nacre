// The animation domain's branch on the method channel: adding animations to layers, timing function
// control points, and CATransaction's class methods.
//
// One domain per file, holding its branches on every channel; each entry point returns whether it
// claims the call.
#import "NacreBridge.h"

namespace nacre_bridge {

const char* AnimationClassName(CAAnimation* anim) {
  // Subclasses first. Getting the order wrong pins the wrapper to the base class, and since the
  // wrapper table caches by pointer it stays the base class from then on: the same pitfall as
  // LayerClassName
  if ([anim isKindOfClass:CASpringAnimation.class]) return "CASpringAnimation";
  if ([anim isKindOfClass:CABasicAnimation.class]) return "CABasicAnimation";
  if ([anim isKindOfClass:CAKeyframeAnimation.class]) return "CAKeyframeAnimation";
  if ([anim isKindOfClass:CAPropertyAnimation.class]) return "CAPropertyAnimation";
  if ([anim isKindOfClass:CAAnimationGroup.class]) return "CAAnimationGroup";
  return "CAAnimation";
}

bool AnimationCallMethod(id object, NSString* sel, const NacreArgs& args,
                         std::string* out, std::string* error) {
  if ([object isKindOfClass:CALayer.class]) {
    CALayer* layer = (CALayer*)object;
    if ([sel isEqualToString:@"addAnimation:forKey:"]) {
      id anim = args.object(0);
      if (![anim isKindOfClass:CAAnimation.class]) {
        *error = "addAnimation: expects a CAAnimation";
        *out = "null";
        return true;
      }
      id key = args.value(1);
      // **This copies the animation.** Changing the original object after adding it has no effect
      // at all, the same kind of fact as CAShapeLayer.path. See docs/api/ca-animation.md
      [layer addAnimation:(CAAnimation*)anim
                   forKey:[key isKindOfClass:NSString.class] ? key : nil];
      *out = "null";
      return true;
    }
    if ([sel isEqualToString:@"removeAllAnimations"]) {
      [layer removeAllAnimations];
      *out = "null";
      return true;
    }
    if ([sel isEqualToString:@"removeAnimationForKey:"]) {
      id key = args.value(0);
      if ([key isKindOfClass:NSString.class]) [layer removeAnimationForKey:key];
      *out = "null";
      return true;
    }
    if ([sel isEqualToString:@"animationKeys"]) {
      // nil and an empty array need not be told apart here: when there are no animations, [] is
      // enough for JS
      *out = EncodeJSON(layer.animationKeys ?: @[]);
      return true;
    }
  }
  if ([object isKindOfClass:CADisplayLink.class]) {
    CADisplayLink* link = (CADisplayLink*)object;
    if ([sel isEqualToString:@"invalidate"]) {
      // Remove it from all modes and release the target (that is, our trampoline)
      [link invalidate];
      *out = "null";
      return true;
    }
    if ([sel isEqualToString:@"addToRunLoop:forMode:"] ||
        [sel isEqualToString:@"removeFromRunLoop:forMode:"]) {
      id loop = args.object(0);
      if (![loop isKindOfClass:NSRunLoop.class]) {
        *error = "addToRunLoop expects an NSRunLoop";
        *out = "null";
        return true;
      }
      NSString* mode = RunLoopModeFromName(args.value(1));
      if (mode == nil) {
        *error = EnumError(@"forMode", args.value(1), NamesForRunLoopMode());
        *out = "null";
        return true;
      }
      if ([sel isEqualToString:@"addToRunLoop:forMode:"]) {
        [link addToRunLoop:(NSRunLoop*)loop forMode:mode];
      } else {
        [link removeFromRunLoop:(NSRunLoop*)loop forMode:mode];
      }
      *out = "null";
      return true;
    }
  }
  if ([object isKindOfClass:CAMediaTimingFunction.class]) {
    if ([sel isEqualToString:@"controlPointAtIndex:"]) {
      // In ObjC this is an out-parameter (float[2]); here it returns a CGPoint instead.
      // "Out-parameters may become return values" is an established mapping rule
      NSUInteger index = NACRE_INT(args.value(0), sel);
      if (index > 3) {
        *error = "controlPointAtIndex: index must be 0…3";
        *out = "null";
        return true;
      }
      float values[2] = {0, 0};
      [(CAMediaTimingFunction*)object getControlPointAtIndex:index values:values];
      *out = EncodeJSON(PointToJSON(CGPointMake(values[0], values[1])));
      return true;
    }
  }
  return false;
}

bool AnimationCallObjectMethod(id object, const std::string& name, const NacreArgs& args,
                               nacre::NativeObjectRef* out, std::string* error) {
  if (![object isKindOfClass:CALayer.class]) return false;
  if (name != "animationForKey:") return false;
  id key = args.value(0);
  if (![key isKindOfClass:NSString.class]) {
    *out = {nullptr, "CAAnimation"};
    return true;
  }
  CAAnimation* anim = [(CALayer*)object animationForKey:key];
  // Note that this gives **the copy held by the layer**, not the object JS originally built. The
  // header says changing any of its properties is undefined behavior
  if (anim == nil) {
    *out = {nullptr, "CAAnimation"};
    return true;
  }
  *out = {NacreKeep(anim), AnimationClassName(anim)};
  return true;
}

// CATransaction is all class methods. It governs **implicit animations**: when properties of a
// standalone sublayer change outside a UIKit animation block, CA adds a 0.25-second animation by
// default, and setDisableActions is the only way to turn that off.
bool TransactionCallClassMethod(const std::string& className, NSString* sel,
                                const NacreArgs& args, std::string* out,
                                std::string* error) {
  if (className != "CATransaction") return false;
  if ([sel isEqualToString:@"begin"]) {
    [CATransaction begin];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"commit"]) {
    @try {
      [CATransaction commit];
    } @catch (NSException* e) {
      // commit without begin makes CA throw. The mistake is the caller's, so catch it and turn it
      // into a TypeError
      *error = [NSString stringWithFormat:@"CATransaction.commit: %@", e.reason].UTF8String;
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"flush"]) {
    [CATransaction flush];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"disableActions"]) {
    *out = EncodeJSON(@([CATransaction disableActions]));
    return true;
  }
  if ([sel isEqualToString:@"setDisableActions:"]) {
    [CATransaction setDisableActions:NACRE_BOOL(args.value(0), sel)];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"animationDuration"]) {
    *out = EncodeJSON(@([CATransaction animationDuration]));
    return true;
  }
  if ([sel isEqualToString:@"setAnimationDuration:"]) {
    [CATransaction setAnimationDuration:NACRE_NUM(args.value(0), sel)];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"setAnimationTimingFunction:"]) {
    id fn = args.object(0);
    if (fn != nil && ![fn isKindOfClass:CAMediaTimingFunction.class]) {
      ObjectTypeError("setAnimationTimingFunction", "CAMediaTimingFunction", true, error);
      *out = "null";
      return true;
    }
    [CATransaction setAnimationTimingFunction:fn];
    *out = "null";
    return true;
  }
  return false;
}

}  // namespace nacre_bridge
