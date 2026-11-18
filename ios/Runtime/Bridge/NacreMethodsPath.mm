// The path domain's branch on the method channel.
//
// One domain per file, holding its branches on every channel; each entry point returns whether it
// claims the call.
//
// Angles are in **radians**, as in Core Graphics; we do not convert for JS. Note that UIKit's y
// axis points down, so 0 radians is due right and increasing angles turn **clockwise**, the
// opposite of the math-class direction; clockwise:YES draws in that direction.
#import "NacreBridge.h"

namespace nacre_bridge {

bool PathCallMethod(id object, NSString* sel, const NacreArgs& args,
                    std::string* out, std::string* error) {
  if (![object isKindOfClass:UIBezierPath.class]) return false;
  UIBezierPath* path = (UIBezierPath*)object;

  if ([sel isEqualToString:@"moveToPoint:"]) {
    [path moveToPoint:JSONToPoint(args.value(0))];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"addLineToPoint:"]) {
    [path addLineToPoint:JSONToPoint(args.value(0))];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"addCurveToPoint:controlPoint1:controlPoint2:"]) {
    [path addCurveToPoint:JSONToPoint(args.value(0))
            controlPoint1:JSONToPoint(args.value(1))
            controlPoint2:JSONToPoint(args.value(2))];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"addQuadCurveToPoint:controlPoint:"]) {
    [path addQuadCurveToPoint:JSONToPoint(args.value(0))
                 controlPoint:JSONToPoint(args.value(1))];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"addArcWithCenter:radius:startAngle:endAngle:clockwise:"]) {
    [path addArcWithCenter:JSONToPoint(args.value(0))
                    radius:NACRE_NUM(args.value(1), sel)
                startAngle:NACRE_NUM(args.value(2), sel)
                  endAngle:NACRE_NUM(args.value(3), sel)
                 clockwise:NACRE_BOOL(args.value(4), sel)];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"closePath"]) {
    [path closePath];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"removeAllPoints"]) {
    [path removeAllPoints];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"appendPath:"]) {
    id other = args.object(0);
    if (![other isKindOfClass:UIBezierPath.class]) {
      *error = "appendPath: expects a UIBezierPath";
      *out = "null";
      return true;
    }
    // What is appended is a copy of the other path; changing it later does not affect this one
    [path appendPath:(UIBezierPath*)other];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"applyTransform:"]) {
    // Modifies this path in place, returns nothing new
    [path applyTransform:JSONToTransform(args.value(0))];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"containsPoint:"]) {
    // Only the **fill area** counts, not the stroke. An open path is treated as closed
    *out = EncodeJSON(@([path containsPoint:JSONToPoint(args.value(0))]));
    return true;
  }
  return false;
}

bool PathCallObjectMethod(id object, const std::string& name, const NacreArgs& args,
                          nacre::NativeObjectRef* out, std::string* error) {
  if (![object isKindOfClass:UIBezierPath.class]) return false;
  UIBezierPath* path = (UIBezierPath*)object;
  if (name == "bezierPathByReversingPath") {
    // Builds a new path, leaving the original untouched. The direction affects winding under the
    // nonZero fill rule
    *out = {NacreKeep([path bezierPathByReversingPath]), "UIBezierPath"};
    return true;
  }
  return false;
}

}  // namespace nacre_bridge
