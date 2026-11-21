// One domain: a layer's shadowPath. The shadow is drawn in the shape of this path, and the system
// no longer computes the shape from the layer's content.
//
// With a shadow set but no shadowPath, the system recomputes the shadow's shape every frame from
// the opaque pixels of the layer (and its sublayers); when a screenful of dozens of cards scrolls
// in a list, this is where the time goes. Giving it a rounded rectangle matching the card skips
// that step.
//
// Written the same way as CAShapeLayer.path (that one is in the core's NacrePropsLayer.mm): native
// stores a CGPath and wraps a new UIBezierPath when it is read back; the JS side remembers the
// object written and returns it first. CGPath is immutable, so a copy is stored: changing that
// UIBezierPath after writing it does not change the shadow.
#import "NacreBridge.h"

namespace nacre_bridge {

static nacre::NativeObjectRef ReadShadowPathObjectProperty(id object, const std::string& name) {
  if (![object isKindOfClass:CALayer.class]) return {};
  if (name == "shadowPath") {
    CGPathRef path = ((CALayer*)object).shadowPath;
    if (path == NULL) return {nullptr, "UIBezierPath"};
    return {NacreKeep([UIBezierPath bezierPathWithCGPath:path]), "UIBezierPath"};
  }
  return {};
}

static bool WriteShadowPathObjectProperty(id object, const std::string& name, id value,
                                          std::string* error) {
  if (![object isKindOfClass:CALayer.class]) return false;
  if (name == "shadowPath") {
    if (value != nil && ![value isKindOfClass:UIBezierPath.class]) {
      ObjectTypeError(name, "UIBezierPath", true, error);
      return true;
    }
    ((CALayer*)object).shadowPath = ((UIBezierPath*)value).CGPath;
    return true;
  }
  return false;
}

}  // namespace nacre_bridge

@interface NacreShadowPathDomain : NSObject
@end
@implementation NacreShadowPathDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "shadow-path";
  d.classes = {CALayer.class};
  d.readObject = nacre_bridge::ReadShadowPathObjectProperty;
  d.writeObject = nacre_bridge::WriteShadowPathObjectProperty;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
