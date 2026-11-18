// Enums of the animation domain: fill modes, timing function names, animation event names.
//
// Both are NSString constants (kCAFillModeForwards, kCAMediaTimingFunctionEaseIn), not NS_ENUM, so
// they go through NACRE_STRING_ENUM_MAP rather than NACRE_ENUM_MAP.
#import "NacreBridge.h"

namespace nacre_bridge {

// What the animated property shows once the animation has finished (or before it starts).
// The default is removed: the animation is taken off as soon as it ends and the property snaps back
// to the model value. **This is the behavior most often mistaken for a bug**; the right approach is
// to set the model value as well.
NACRE_STRING_ENUM_MAP(FillMode,
                      @[ @"removed", kCAFillModeRemoved ],
                      @[ @"forwards", kCAFillModeForwards ],
                      @[ @"backwards", kCAFillModeBackwards ],
                      @[ @"both", kCAFillModeBoth ])

// The five built-in timing functions. default and easeInEaseOut are not the same: default's control
// points are (0.25, 0.1) (0.25, 1), easeInEaseOut's are (0.42, 0) (0.58, 1).
NACRE_STRING_ENUM_MAP(TimingFunctionName,
                      @[ @"linear", kCAMediaTimingFunctionLinear ],
                      @[ @"easeIn", kCAMediaTimingFunctionEaseIn ],
                      @[ @"easeOut", kCAMediaTimingFunctionEaseOut ],
                      @[ @"easeInEaseOut", kCAMediaTimingFunctionEaseInEaseOut ],
                      @[ @"default", kCAMediaTimingFunctionDefault ])

// How to interpolate between keyframes.
//
// paced and cubicPaced **ignore keyTimes and timingFunctions** and spread the distance evenly
// themselves; use them for constant-speed movement along a path. discrete does not interpolate and
// jumps at each key time.
NACRE_STRING_ENUM_MAP(CalculationMode,
                      @[ @"linear", kCAAnimationLinear ],
                      @[ @"discrete", kCAAnimationDiscrete ],
                      @[ @"paced", kCAAnimationPaced ],
                      @[ @"cubic", kCAAnimationCubic ],
                      @[ @"cubicPaced", kCAAnimationCubicPaced ])

// Whether to rotate along the path's tangent while moving along it.
// **Only meaningful when path is given** (the header says the effect of a non-nil value without a
// path is undefined).
// autoReverse is the tangent direction rotated a further 180°.
NACRE_STRING_ENUM_MAP(RotationMode,
                      @[ @"auto", kCAAnimationRotateAuto ],
                      @[ @"autoReverse", kCAAnimationRotateAutoReverse ])

// Run loop modes. A CADisplayLink starts firing only after it is added to a mode.
//
// **The difference between default and common is whether it keeps running while scrolling**: the
// most common display link pitfall. During scrolling the main run loop switches to tracking mode,
// and sources added only to default stop.
// nacre:enum-type RunLoopMode = NSRunLoopMode
NACRE_STRING_ENUM_MAP(RunLoopMode,
                      @[ @"default", NSDefaultRunLoopMode ],
                      @[ @"common", NSRunLoopCommonModes ],
                      @[ @"tracking", UITrackingRunLoopMode ])

// The animation's own two events. They come from CAAnimationDelegate through a trampoline and do
// not need overrides forwarded to JS.
static NSArray<NSString*>* AnimationEventNamesList(void) {
  static NSArray<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ names = @[ @"start", @"stop" ]; });
  return names;
}

BOOL IsAnimationEventName(NSString* name) {
  return [name isKindOfClass:NSString.class] &&
         [AnimationEventNamesList() containsObject:name];
}

NSString* NamesForAnimationEvent(void) {
  return [AnimationEventNamesList() componentsJoinedByString:@" / "];
}

// CADisplayLink has only one event. A separate table, because the subscription channel is routed by
// class
BOOL IsDisplayLinkEventName(NSString* name) {
  return [name isKindOfClass:NSString.class] && [name isEqualToString:@"tick"];
}

NSString* NamesForDisplayLinkEvent(void) { return @"tick"; }

}  // namespace nacre_bridge
