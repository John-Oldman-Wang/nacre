// The layer domain's branch on the method channel.
//
// One domain per file, holding its branches on every channel; each entry point returns whether it
// claims the call. Newly written dispatch chains follow the established rule, so splitting later is
// a pure move.
//
// Only hierarchy operations are here. Sublayers **do not use Auto Layout**: on iOS, CALayer's
// autoresizingMask and layoutManager are both marked API_UNAVAILABLE(ios), and constraints do not
// apply to layers, so frame can only be set by JS itself.
#import "NacreBridge.h"

namespace nacre_bridge {

bool LayerCallMethod(id object, NSString* sel, const NacreArgs& args,
                     std::string* out, std::string* error) {
  if (![object isKindOfClass:CALayer.class]) return false;
  CALayer* layer = (CALayer*)object;
  auto layerArg = [&](size_t i) -> CALayer* {
    id v = args.object(i);
    return [v isKindOfClass:CALayer.class] ? (CALayer*)v : nil;
  };

  if ([sel isEqualToString:@"addSublayer:"]) {
    CALayer* child = layerArg(0);
    if (child == nil) {
      *error = "addSublayer: expects a CALayer";
      *out = "null";
      return true;
    }
    [layer addSublayer:child];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"insertSublayer:atIndex:"]) {
    CALayer* child = layerArg(0);
    if (child == nil) {
      *error = "insertSublayer: expects a CALayer";
      *out = "null";
      return true;
    }
    // The index is unsigned: a negative number converted directly would wrap into an astronomically
    // large value
    NSInteger index = NACRE_INT(args.value(1), sel);
    if (index < 0) {
      *error = "insertSublayer:atIndex: index must not be negative";
      *out = "null";
      return true;
    }
    // UIKit throws when the index is out of range. The mistake is the caller's, so catch it and
    // turn it into a TypeError
    @try {
      [layer insertSublayer:child atIndex:(unsigned)index];
    } @catch (NSException* e) {
      *error = [NSString stringWithFormat:@"insertSublayer:atIndex: %@", e.reason].UTF8String;
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"insertSublayer:above:"] ||
      [sel isEqualToString:@"insertSublayer:below:"]) {
    CALayer* child = layerArg(0);
    CALayer* sibling = layerArg(1);
    if (child == nil || sibling == nil) {
      *error = "insertSublayer: expects two CALayers";
      *out = "null";
      return true;
    }
    if ([sel isEqualToString:@"insertSublayer:above:"]) {
      [layer insertSublayer:child above:sibling];
    } else {
      [layer insertSublayer:child below:sibling];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"removeFromSuperlayer"]) {
    [layer removeFromSuperlayer];
    *out = "null";
    return true;
  }
  return false;
}

}  // namespace nacre_bridge
