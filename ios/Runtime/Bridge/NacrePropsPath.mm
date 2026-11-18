// Path properties. UIBezierPath has only one writable property (the fill rule); the rest are
// computed.
//
// Property dispatch is split by capability domain; this file holds only this domain. The calling
// order is in NacreProperties.mm.
//
// The stroking properties (lineWidth / lineCapStyle / lineJoinStyle / miterLimit / flatness /
// setLineDash:) are **deliberately not exposed**: they only serve -fill / -stroke, which need a
// current CGContext (only available by overriding drawing methods). When a path is drawn on a CAShapeLayer, the
// layer's own properties of the same names take effect; exposing the path's set too would mean two
// sets of settings, one of which never has any effect.
#import "NacreBridge.h"

namespace nacre_bridge {

id ReadPathProperty(id object, NSString* key) {
  if (![object isKindOfClass:UIBezierPath.class]) return nil;
  UIBezierPath* path = (UIBezierPath*)object;
  if ([key isEqualToString:@"usesEvenOddFillRule"]) {
    return @(path.usesEvenOddFillRule);
  }
  if ([key isEqualToString:@"isEmpty"]) {
    return @(path.isEmpty);
  }
  if ([key isEqualToString:@"bounds"]) {
    return RectToJSON(path.bounds);
  }
  if ([key isEqualToString:@"currentPoint"]) {
    // For an empty path UIKit returns CGPointZero and does not throw
    return PointToJSON(path.currentPoint);
  }
  return nil;
}

BOOL WritePathProperty(id object, NSString* key, id value, std::string* error) {
  if (![object isKindOfClass:UIBezierPath.class]) return NO;
  UIBezierPath* path = (UIBezierPath*)object;
  if ([key isEqualToString:@"usesEvenOddFillRule"]) {
    path.usesEvenOddFillRule = NACRE_BOOL(value, key);
    return YES;
  }
  return NO;
}

}  // namespace nacre_bridge
