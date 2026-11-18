// UIView animation: animateWithDuration... and performWithoutAnimation.
//
// These two APIs take a block and **run it inside the call**: UIKit records the property values
// before and after the block, and the difference is what gets animated. So that piece of JS must
// run to completion on the spot; deferred by a turn there would be no animation at all. This is the
// "code run on the spot" kind of synchronous callback, and also the first user of "JS calls
// native, native calls back into JS" (nesting).
//
// JS functions cannot cross the bridge: the JS side registers the function under a number
// (callWithBlock), and native calls back by number inside the block (NacreCallBlock). The
// animation-finished notification needs no answer and is called on the next turn
// (NacreCallBlockLater); the JS side uses it to settle a Promise.
//
// This domain is registered (the +load at the end of the file).

#import "NacreBridge.h"

namespace nacre_bridge {

// Options. In the header this is an NS_OPTIONS, but the four curves are not separate bits (they are
// one number occupying bits 16-19), so only the "name -> value, ORed together" half is used here,
// with no reverse lookup.
// The transition group (transition...) is for transitionWithView: and is not bound.
// The union type in the d.ts shares its name, so check-api.sh checks the values automatically
NACRE_MASK_MAP(ViewAnimationOptions, UIViewAnimationOptions,
               @"layoutSubviews": @(UIViewAnimationOptionLayoutSubviews),
               @"allowUserInteraction": @(UIViewAnimationOptionAllowUserInteraction),
               @"beginFromCurrentState": @(UIViewAnimationOptionBeginFromCurrentState),
               @"repeat": @(UIViewAnimationOptionRepeat),
               @"autoreverse": @(UIViewAnimationOptionAutoreverse),
               @"overrideInheritedDuration": @(UIViewAnimationOptionOverrideInheritedDuration),
               @"overrideInheritedCurve": @(UIViewAnimationOptionOverrideInheritedCurve),
               @"allowAnimatedContent": @(UIViewAnimationOptionAllowAnimatedContent),
               @"overrideInheritedOptions": @(UIViewAnimationOptionOverrideInheritedOptions),
               @"curveEaseInOut": @(UIViewAnimationOptionCurveEaseInOut),
               @"curveEaseIn": @(UIViewAnimationOptionCurveEaseIn),
               @"curveEaseOut": @(UIViewAnimationOptionCurveEaseOut),
               @"curveLinear": @(UIViewAnimationOptionCurveLinear))

static bool ViewAnimationClassCall(const std::string& className, NSString* sel,
                                   const NacreArgs& args, std::string* out,
                                   std::string* error) {
  if (className != "UIView") return false;

  // [block]
  if ([sel isEqualToString:@"performWithoutAnimation:"]) {
    const NSInteger block = NACRE_INT(args.value(0), @"performWithoutAnimation");
    [UIView performWithoutAnimation:^{
      NacreCallBlock(block, @"[]");
    }];
    *out = "null";
    return true;
  }

  // [duration, delay, options, animations, completion]
  // [duration, delay, damping, velocity, options, animations, completion]
  const BOOL plain =
      [sel isEqualToString:@"animateWithDuration:delay:options:animations:completion:"];
  const BOOL spring = [sel isEqualToString:
      @"animateWithDuration:delay:usingSpringWithDamping:initialSpringVelocity:options:"
      @"animations:completion:"];
  if (!plain && !spring) return false;

  const NSTimeInterval duration = NACRE_NUM(args.value(0), @"duration");
  const NSTimeInterval delay = NACRE_NUM(args.value(1), @"delay");
  CGFloat damping = 0;
  CGFloat velocity = 0;
  NSUInteger next = 2;
  if (spring) {
    damping = NACRE_NUM(args.value(2), @"usingSpringWithDamping");
    velocity = NACRE_NUM(args.value(3), @"initialSpringVelocity");
    next = 4;
  }
  UIViewAnimationOptions options = 0;
  id bad = nil;
  if (!ViewAnimationOptionsFromNames(args.value(next), &options, &bad)) {
    *error = bad != nil
                 ? EnumError(@"options", bad, NamesForViewAnimationOptions())
                 : [NSString stringWithFormat:
                       @"options needs an array of option names; expected any of: %@",
                       NamesForViewAnimationOptions()].UTF8String;
    return true;
  }
  const NSInteger animations = NACRE_INT(args.value(next + 1), @"animations");
  const NSInteger completion = NACRE_INT(args.value(next + 2), @"completion");

  void (^run)(void) = ^{
    NacreCallBlock(animations, @"[]");
  };
  // The finished notification is deferred by a turn: the system does not wait for an answer.
  // finished cannot be read back later, so it is carried along
  void (^done)(BOOL) = ^(BOOL finished) {
    NacreCallBlockLater(completion, finished ? @"[true]" : @"[false]");
  };
  if (spring) {
    [UIView animateWithDuration:duration
                          delay:delay
         usingSpringWithDamping:damping
          initialSpringVelocity:velocity
                        options:options
                     animations:run
                     completion:done];
  } else {
    [UIView animateWithDuration:duration
                          delay:delay
                        options:options
                     animations:run
                     completion:done];
  }
  *out = "null";
  return true;
}

}  // namespace nacre_bridge

@interface NacreViewAnimationDomain : NSObject
@end
@implementation NacreViewAnimationDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "view-animation";
  d.classCall = nacre_bridge::ViewAnimationClassCall;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
