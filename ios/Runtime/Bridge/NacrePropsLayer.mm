// Layers. CALayer's geometry, hierarchy and appearance, plus CAGradientLayer and CAShapeLayer.
//
// Property dispatch is split by capability domain; this file holds only this domain. The calling
// order is in NacreProperties.mm.
//
// Note that this domain comes before View, while names like frame / bounds / isHidden exist on
// both. They do not clash because every branch first asks isKindOfClass:CALayer.class, which a
// UIView never passes.

#import "NacreBridge.h"

namespace nacre_bridge {

const char* LayerClassName(CALayer* layer) {
  if ([layer isKindOfClass:CAGradientLayer.class]) return "CAGradientLayer";
  if ([layer isKindOfClass:CAShapeLayer.class]) return "CAShapeLayer";
  return "CALayer";
}

id ReadLayerProperty(id object, NSString* key) {
  id value = nil;
  // Subclasses first: a gradient layer is also a CALayer, but only it has these keys
  if ([object isKindOfClass:CAGradientLayer.class]) {
    CAGradientLayer* gradient = (CAGradientLayer*)object;
    if ([key isEqualToString:@"locations"]) {
      // nil and an empty array are different in CA (nil = evenly distributed), so do not turn nil
      // into []
      value = gradient.locations ?: (id)NSNull.null;
    } else if ([key isEqualToString:@"startPoint"]) {
      value = PointToJSON(gradient.startPoint);
    } else if ([key isEqualToString:@"endPoint"]) {
      value = PointToJSON(gradient.endPoint);
    } else if ([key isEqualToString:@"type"]) {
      value = NameForGradientType(gradient.type);
    }
    if (value != nil) return value;
  }
  if ([object isKindOfClass:CAShapeLayer.class]) {
    CAShapeLayer* shape = (CAShapeLayer*)object;
    if ([key isEqualToString:@"fillRule"]) {
      value = NameForFillRule(shape.fillRule);
    } else if ([key isEqualToString:@"lineCap"]) {
      value = NameForLineCap(shape.lineCap);
    } else if ([key isEqualToString:@"lineJoin"]) {
      value = NameForLineJoin(shape.lineJoin);
    } else if ([key isEqualToString:@"lineWidth"]) {
      value = @(shape.lineWidth);
    } else if ([key isEqualToString:@"miterLimit"]) {
      value = @(shape.miterLimit);
    } else if ([key isEqualToString:@"strokeStart"]) {
      value = @(shape.strokeStart);
    } else if ([key isEqualToString:@"strokeEnd"]) {
      value = @(shape.strokeEnd);
    } else if ([key isEqualToString:@"lineDashPhase"]) {
      value = @(shape.lineDashPhase);
    } else if ([key isEqualToString:@"lineDashPattern"]) {
      // Same as locations: nil is not an empty array. nil = a solid line
      value = shape.lineDashPattern ?: (id)NSNull.null;
    }
    if (value != nil) return value;
  }
  if ([object isKindOfClass:CALayer.class]) {
    CALayer* layer = (CALayer*)object;
    if ([key isEqualToString:@"cornerRadius"]) {
      value = @(layer.cornerRadius);
    } else if ([key isEqualToString:@"cornerCurve"]) {
      value = NameForCornerCurve(layer.cornerCurve);
    } else if ([key isEqualToString:@"maskedCorners"]) {
      value = NamesInCornerMask(layer.maskedCorners);
    } else if ([key isEqualToString:@"borderWidth"]) {
      value = @(layer.borderWidth);
    } else if ([key isEqualToString:@"shadowOpacity"]) {
      value = @(layer.shadowOpacity);
    } else if ([key isEqualToString:@"shadowRadius"]) {
      value = @(layer.shadowRadius);
    } else if ([key isEqualToString:@"shadowOffset"]) {
      value = SizeToJSON(layer.shadowOffset);
    } else if ([key isEqualToString:@"frame"]) {
      value = RectToJSON(layer.frame);
    } else if ([key isEqualToString:@"bounds"]) {
      value = RectToJSON(layer.bounds);
    } else if ([key isEqualToString:@"position"]) {
      value = PointToJSON(layer.position);
    } else if ([key isEqualToString:@"zPosition"]) {
      value = @(layer.zPosition);
    } else if ([key isEqualToString:@"opacity"]) {
      value = @(layer.opacity);
    } else if ([key isEqualToString:@"isHidden"]) {
      value = @(layer.hidden);
    } else if ([key isEqualToString:@"masksToBounds"]) {
      value = @(layer.masksToBounds);
    } else if ([key isEqualToString:@"contentsScale"]) {
      value = @(layer.contentsScale);
    }
  }
  return value;
}

BOOL WriteLayerProperty(id object, NSString* key, id value,
                      std::string* error) {
  if ([object isKindOfClass:CAGradientLayer.class]) {
    CAGradientLayer* gradient = (CAGradientLayer*)object;
    if ([key isEqualToString:@"locations"]) {
      if (value == nil || value == NSNull.null) {
        gradient.locations = nil;
        return YES;
      }
      if (![value isKindOfClass:NSArray.class]) {
        *error = "locations needs an array of numbers, or null";
        return YES;
      }
      for (id n in (NSArray*)value) {
        if (![n isKindOfClass:NSNumber.class]) {
          *error = "locations needs an array of numbers, or null";
          return YES;
        }
      }
      gradient.locations = value;
      return YES;
    }
    if ([key isEqualToString:@"startPoint"]) {
      gradient.startPoint = JSONToPoint(value);
      return YES;
    }
    if ([key isEqualToString:@"endPoint"]) {
      gradient.endPoint = JSONToPoint(value);
      return YES;
    }
    if ([key isEqualToString:@"type"]) {
      NSString* type = GradientTypeFromName(value);
      if (type == nil) {
        *error = EnumError(@"type", value, NamesForGradientType());
        return YES;
      }
      gradient.type = type;
      return YES;
    }
  }
  if ([object isKindOfClass:CAShapeLayer.class]) {
    CAShapeLayer* shape = (CAShapeLayer*)object;
    if ([key isEqualToString:@"fillRule"]) {
      NSString* rule = FillRuleFromName(value);
      if (rule == nil) {
        *error = EnumError(@"fillRule", value, NamesForFillRule());
        return YES;
      }
      shape.fillRule = rule;
      return YES;
    }
    if ([key isEqualToString:@"lineCap"]) {
      NSString* cap = LineCapFromName(value);
      if (cap == nil) {
        *error = EnumError(@"lineCap", value, NamesForLineCap());
        return YES;
      }
      shape.lineCap = cap;
      return YES;
    }
    if ([key isEqualToString:@"lineJoin"]) {
      NSString* join = LineJoinFromName(value);
      if (join == nil) {
        *error = EnumError(@"lineJoin", value, NamesForLineJoin());
        return YES;
      }
      shape.lineJoin = join;
      return YES;
    }
    if ([key isEqualToString:@"lineWidth"]) {
      shape.lineWidth = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"miterLimit"]) {
      shape.miterLimit = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"strokeStart"]) {
      shape.strokeStart = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"strokeEnd"]) {
      shape.strokeEnd = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"lineDashPhase"]) {
      shape.lineDashPhase = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"lineDashPattern"]) {
      if (value == nil || value == NSNull.null) {
        shape.lineDashPattern = nil;
        return YES;
      }
      if (![value isKindOfClass:NSArray.class]) {
        *error = "lineDashPattern needs an array of numbers, or null";
        return YES;
      }
      for (id n in (NSArray*)value) {
        if (![n isKindOfClass:NSNumber.class]) {
          *error = "lineDashPattern needs an array of numbers, or null";
          return YES;
        }
      }
      shape.lineDashPattern = value;
      return YES;
    }
  }
  if ([object isKindOfClass:CALayer.class]) {
    CALayer* layer = (CALayer*)object;
    if ([key isEqualToString:@"cornerRadius"]) {
      layer.cornerRadius = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"borderWidth"]) {
      layer.borderWidth = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"shadowOpacity"]) {
      layer.shadowOpacity = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"shadowRadius"]) {
      layer.shadowRadius = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"shadowOffset"]) {
      layer.shadowOffset = JSONToSize(value);
      return YES;
    }
    if ([key isEqualToString:@"frame"]) {
      layer.frame = JSONToRect(value);
      return YES;
    }
    if ([key isEqualToString:@"bounds"]) {
      layer.bounds = JSONToRect(value);
      return YES;
    }
    if ([key isEqualToString:@"position"]) {
      layer.position = JSONToPoint(value);
      return YES;
    }
    if ([key isEqualToString:@"zPosition"]) {
      layer.zPosition = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"opacity"]) {
      layer.opacity = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"isHidden"]) {
      layer.hidden = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"masksToBounds"]) {
      layer.masksToBounds = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"contentsScale"]) {
      layer.contentsScale = NACRE_NUM(value, key);
      return YES;
    }
    if ([key isEqualToString:@"cornerCurve"]) {
      NSString* curve = CornerCurveFromName(value);
      if (curve == nil) {
        *error = EnumError(@"cornerCurve", value, NamesForCornerCurve());
        return YES;
      }
      layer.cornerCurve = curve;
      return YES;
    }
    if ([key isEqualToString:@"maskedCorners"]) {
      CACornerMask mask;
      id bad = nil;
      if (!CornerMaskFromNames(value, &mask, &bad)) {
        *error = bad != nil
                     ? EnumError(@"maskedCorners", bad, NamesForCornerMask())
                     : [NSString stringWithFormat:
                           @"maskedCorners needs an array of names; expected any of: %@",
                           NamesForCornerMask()].UTF8String;
        return YES;
      }
      layer.maskedCorners = mask;
      return YES;
    }
  }
  return NO;
}

nacre::NativeObjectRef ReadLayerObjectProperty(id object,
                                            const std::string& name) {
  // CGColorRef is not an ObjC object; the JS side always uses UIColor. Reading creates a new
  // wrapper, and dynamic colors get fixed at this step, see docs/api/ca-layer.md.
  if ([object isKindOfClass:CALayer.class]) {
    CALayer* layer = (CALayer*)object;
    // Null pointer + class name = "this property exists, but its value is nil"; a bare {} now means
    // "this domain does not know the name", and the two can no longer share one representation
    if (name == "contents") {
      // contents is id in ObjC. Only CGImage is recognized; content a view draws itself is another
      // type (the system's backing store), and that reads as null.
      // A new wrapper is created each time; the JS side prefers to return the object in its mirror,
      // as with path
      id contents = layer.contents;
      if (contents == nil ||
          CFGetTypeID((__bridge CFTypeRef)contents) != CGImageGetTypeID()) {
        return {nullptr, "UIImage"};
      }
      return {NacreKeep([UIImage imageWithCGImage:(__bridge CGImageRef)contents]),
              "UIImage"};
    }
    if (name == "borderColor") {
      if (layer.borderColor == NULL) return {nullptr, "UIColor"};
      return {NacreKeep([UIColor colorWithCGColor:layer.borderColor]), "UIColor"};
    }
    if (name == "shadowColor") {
      if (layer.shadowColor == NULL) return {nullptr, "UIColor"};
      return {NacreKeep([UIColor colorWithCGColor:layer.shadowColor]), "UIColor"};
    }
    if (name == "backgroundColor") {
      if (layer.backgroundColor == NULL) return {nullptr, "UIColor"};
      return {NacreKeep([UIColor colorWithCGColor:layer.backgroundColor]), "UIColor"};
    }
    if (name == "path" && [layer isKindOfClass:CAShapeLayer.class]) {
      CGPathRef cg = ((CAShapeLayer*)layer).path;
      if (cg == NULL) return {nullptr, "UIBezierPath"};
      // A new wrapper is created each time; the JS side prefers to return the object in its mirror
      // and only comes here when the mirror has none
      return {NacreKeep([UIBezierPath bezierPathWithCGPath:cg]), "UIBezierPath"};
    }
    if (name == "fillColor" && [layer isKindOfClass:CAShapeLayer.class]) {
      CGColorRef cg = ((CAShapeLayer*)layer).fillColor;
      if (cg == NULL) return {nullptr, "UIColor"};
      return {NacreKeep([UIColor colorWithCGColor:cg]), "UIColor"};
    }
    if (name == "strokeColor" && [layer isKindOfClass:CAShapeLayer.class]) {
      CGColorRef cg = ((CAShapeLayer*)layer).strokeColor;
      if (cg == NULL) return {nullptr, "UIColor"};
      return {NacreKeep([UIColor colorWithCGColor:cg]), "UIColor"};
    }
    if (name == "superlayer") {
      CALayer* super = layer.superlayer;
      if (super == nil) return {nullptr, "CALayer"};
      return {NacreKeep(super), LayerClassName(super)};
    }
  }
  return {};
}

// Which view this layer belongs to. It may itself be the layer behind some view (its delegate is
// then that view); a sublayer created on its own has no matching view, so walk up the superlayers.
// If none is found all the way up (not attached to any view yet), it is nil
static UIView* OwningView(CALayer* layer) {
  for (CALayer* up = layer; up != nil; up = up.superlayer) {
    id delegate = up.delegate;
    if ([delegate isKindOfClass:UIView.class]) return (UIView*)delegate;
  }
  return nil;
}

// A color must become a CGColor before it is handed to a layer, and a CGColor has no "changes with
// appearance" layer, so a dynamic color is resolved to a concrete color at this moment. Whose
// appearance it is resolved with: **the view this layer belongs to**. Taking .CGColor directly
// would use the system's "current" appearance, which on a view forced to dark resolves to the light
// value (measured).
// A layer that belongs to no view has nobody to ask, so it still uses the system's appearance at
// that moment
static CGColorRef ResolvedCGColor(UIColor* color, CALayer* layer) {
  if (color == nil) return NULL;
  UIView* view = OwningView(layer);
  if (view != nil) color = [color resolvedColorWithTraitCollection:view.traitCollection];
  return color.CGColor;
}

void WriteLayerObjectProperty(id object, const std::string& name, id value,
                              std::string* error) {
  if ([object isKindOfClass:CALayer.class]) {
    CALayer* layer = (CALayer*)object;
    // Colors are taken inside each branch and cannot be hoisted: path's value is a UIBezierPath
    if (name == "contents") {
      // What is taken is the CGImage. nil is valid and means no contents. Images without a bitmap,
      // such as SF Symbols, have no CGImage, so writing one clears the contents
      UIImage* image = NACRE_OBJECT_OR_NIL(value, UIImage, name);
      layer.contents = (__bridge id)image.CGImage;
    } else if (name == "borderColor") {
      layer.borderColor = ResolvedCGColor(NACRE_OBJECT_OR_NIL(value, UIColor, name), layer);
    } else if (name == "shadowColor") {
      layer.shadowColor = ResolvedCGColor(NACRE_OBJECT_OR_NIL(value, UIColor, name), layer);
    } else if (name == "backgroundColor") {
      layer.backgroundColor = ResolvedCGColor(NACRE_OBJECT_OR_NIL(value, UIColor, name), layer);
    } else if ([layer isKindOfClass:CAShapeLayer.class]) {
      CAShapeLayer* shape = (CAShapeLayer*)layer;
      if (name == "fillColor") {
        shape.fillColor = ResolvedCGColor(NACRE_OBJECT_OR_NIL(value, UIColor, name), shape);
      } else if (name == "strokeColor") {
        shape.strokeColor = ResolvedCGColor(NACRE_OBJECT_OR_NIL(value, UIColor, name), shape);
      } else if (name == "path") {
        // What is taken is the CGPath. nil is valid and means draw nothing
        UIBezierPath* p = NACRE_OBJECT_OR_NIL(value, UIBezierPath, name);
        shape.path = p.CGPath;
      }
    }
  }
}

void ReadLayerObjectArray(id object, const std::string& name,
                          std::vector<nacre::NativeObjectRef>& refs) {
  if ([object isKindOfClass:CAGradientLayer.class] && name == "colors") {
    // What is stored is a CGColorRef, wrapped back into a UIColor for JS: the same path as
    // borderColor, so the wrapper read back is not the same object as the one written
    for (id c in ((CAGradientLayer*)object).colors) {
      CGColorRef cg = (__bridge CGColorRef)c;
      refs.push_back({NacreKeep([UIColor colorWithCGColor:cg]), "UIColor"});
    }
  }
  if ([object isKindOfClass:CALayer.class] && name == "sublayers") {
    for (CALayer* child in ((CALayer*)object).sublayers) {
      refs.push_back({NacreKeep(child), LayerClassName(child)});
    }
  }
}

BOOL WriteLayerObjectArray(id object, const std::string& name,
                           const std::vector<void*>& values, std::string* error) {
  if ([object isKindOfClass:CAGradientLayer.class] && name == "colors") {
    NSMutableArray* list = [NSMutableArray array];
    for (void* ptr : values) {
      id v = (__bridge id)ptr;
      if (![v isKindOfClass:UIColor.class]) {
        *error = "colors needs an array of colors";
        return YES;
      }
      [list addObject:(__bridge id)ResolvedCGColor((UIColor*)v, (CALayer*)object)];
    }
    ((CAGradientLayer*)object).colors = list;
    return YES;
  }
  return NO;
}

}  // namespace nacre_bridge
