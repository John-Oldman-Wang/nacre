// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Animation: the CAAnimation family, timing functions, transactions.

/**
 * A timing function. Two sources: the five built-in names, or a cubic Bézier with four control
 * points.
 *
 * Cannot be created with `new`: ObjC's `initWithControlPoints` takes four floats, while the
 * construction channel only passes object handles.
 */
declare class CAMediaTimingFunction extends NSObject {
  private constructor();
  static functionWithName(name: CAMediaTimingFunctionName): CAMediaTimingFunction;
  static functionWithControlPoints(
    c1x: number, c1y: number, c2x: number, c2y: number,
  ): CAMediaTimingFunction;
  /**
   * ObjC uses an out parameter (`float[2]`); here it returns a point instead.
   *
   * 0 and 3 are the end points, always (0, 0) and (1, 1); only 1 and 2 are control points.
   */
  controlPointAtIndex(index: number): CGPoint;
}

/** The event object for each event name on an animation. */
interface CAAnimationEventMap {
  /** The animation started. */
  'start': Event;
  /** The animation stopped: it finished, or it was removed. */
  'stop': CAAnimationEvent;
}

/**
 * Base class of animations. Cannot be constructed directly; use {@link CABasicAnimation}.
 *
 * It is an `EventTarget`:
 *
 * ```js
 * anim.addEventListener('stop', (e) => {
 *   console.log('Animation ended, finished:', e.finished);
 * });
 * ```
 *
 * The `finished` on the `stop` event **belongs to the event**: that fact cannot be read from the
 * animation object. It is `false` when the animation is cut off by `removeAnimationForKey`.
 */
declare class CAAnimation extends NSObject {
  protected constructor();
  addEventListener<K extends keyof CAAnimationEventMap>(
    type: K,
    callback: ((event: CAAnimationEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof CAAnimationEventMap>(
    type: K,
    callback: ((event: CAAnimationEventMap[K]) => void) | null,
  ): void;

  // ---- Timing (from CAMediaTiming) ----
  /**
   * Seconds. **0 does not mean "no animation"**: when added to a layer, 0 is replaced by the
   * current transaction's `animationDuration`, which is 0.25 seconds if never set.
   */
  duration: number;
  /** The start time relative to the parent timeline. Defaults to 0 = immediately. */
  beginTime: number;
  /** The rate of time. 2 is twice as fast, 0 stops it. Defaults to 1. */
  speed: number;
  timeOffset: number;
  /**
   * How many times to repeat; can be fractional (1.5 = one and a half runs). Use `Infinity` to loop
   * forever.
   */
  repeatCount: number;
  repeatDuration: number;
  /** Runs backwards to the start after finishing. Combine with `repeatCount` for a pulse. */
  autoreverses: boolean;
  /** What the property shows outside the active interval. Defaults to `'removed'`. */
  fillMode: CAMediaTimingFillMode;

  // ---- Curve and completion ----
  timingFunction: CAMediaTimingFunction | null;
  /**
   * Defaults to `true`: the animation is removed when it finishes and the property **snaps back
   * to the model value**.
   *
   * This is the Core Animation behavior most often mistaken for a bug. The right fix is not to
   * set this to `false` (that leaves a finished animation stuck on the layer) but to **set the
   * model value to the end value at the same time as adding the animation**.
   */
  removedOnCompletion: boolean;
}

/** The animation's `stop` event. `start` is a plain `Event`. */
declare class CAAnimationEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<CAAnimationEvent, 'finished'>>);
  /** Whether the animation ran to completion (`true`) or was removed (`false`). */
  readonly finished: boolean;
}

/** Animates one property. Cannot be constructed itself; use {@link CABasicAnimation}. */
declare class CAPropertyAnimation extends CAAnimation {
  protected constructor();
  /**
   * Which property to animate. A name the runtime does not recognize throws immediately, listing
   * the full table.
   */
  keyPath: CAAnimationKeyPath | null;
}

/**
 * Goes from one value to another.
 *
 * ```js
 * const draw = CABasicAnimation.animationWithKeyPath('strokeEnd');
 * draw.fromValue = 0;
 * draw.toValue = 1;
 * draw.duration = 0.8;
 * draw.timingFunction = CAMediaTimingFunction.functionWithName('easeInEaseOut');
 * shape.strokeEnd = 1;                      // set the model value too, or it snaps back
 * shape.addAnimation(draw, { forKey: 'draw' });
 * ```
 *
 * **`keyPath` decides** which type `fromValue` / `toValue` / `byValue` take: `'opacity'` takes
 * a number, `'position'` a `CGPoint`, `'strokeColor'` a color, `'path'` a `UIBezierPath`. So
 * **set `keyPath` first**, otherwise the assignment throws.
 */
declare class CABasicAnimation extends CAPropertyAnimation {
  /** Creates an animation without a `keyPath`. Usually use `animationWithKeyPath` directly. */
  constructor();
  static animationWithKeyPath(keyPath: CAAnimationKeyPath): CABasicAnimation;

  get fromValue(): CAAnimationValue | null;
  set fromValue(value: CAAnimationValueInput | null);
  get toValue(): CAAnimationValue | null;
  set toValue(value: CAAnimationValueInput | null);
  /** A relative amount: `toValue = fromValue + byValue`. */
  get byValue(): CAAnimationValue | null;
  set byValue(value: CAAnimationValueInput | null);
}

/**
 * An animation value as read. Colors read back as strings, the same as color properties on layers.
 */
type CAAnimationValue = number | CGPoint | CGSize | CGRect | CATransform3D | string | UIBezierPath | UIImage;
/**
 * An animation value as written. `keyPath` decides which kind is needed; the wrong one throws
 * immediately.
 */
type CAAnimationValueInput =
  | number | CGPointLike | CGSizeLike | CGRectLike | CATransform3DLike | ColorValue | UIBezierPath | UIImage;

/**
 * Transactions. They govern **implicit animations**: when a property of a standalone sublayer
 * changes outside a UIKit animation block, Core Animation animates it for 0.25 seconds by
 * default.
 *
 * ```js
 * CATransaction.begin();
 * CATransaction.setDisableActions(true);
 * shape.strokeEnd = 1;        // takes effect immediately, no animation
 * CATransaction.commit();
 * ```
 *
 * Everything is a class method and there are no instances, so it cannot be constructed.
 */
declare class CATransaction {
  private constructor();
  static begin(): void;
  /** `commit` without `begin` throws. */
  static commit(): void;
  static flush(): void;
  static disableActions(): boolean;
  /** Turns off implicit animations. Only applies within the current transaction. */
  static setDisableActions(value: boolean): void;
  static animationDuration(): number;
  static setAnimationDuration(value: number): void;
  static animationTimingFunction(): CAMediaTimingFunction | null;
  static setAnimationTimingFunction(value: CAMediaTimingFunction | null): void;
}

/**
 * Several keyframes, or movement along a path.
 *
 * ```js
 * const walk = CAKeyframeAnimation.animationWithKeyPath('position');
 * walk.path = trail;                 // a UIBezierPath
 * walk.rotationMode = 'auto';        // rotate along the tangent
 * walk.calculationMode = 'paced';    // constant speed
 * walk.duration = 3;
 * dot.addAnimation(walk, { forKey: 'walk' });
 * ```
 *
 * As with `CABasicAnimation.toValue`, `keyPath` decides the type of `values`, so here too
 * **set `keyPath` first**.
 */
declare class CAKeyframeAnimation extends CAPropertyAnimation {
  constructor();
  static animationWithKeyPath(keyPath: CAAnimationKeyPath): CAKeyframeAnimation;

  /** A series of keyframe values. `keyPath` decides which kind is needed. */
  get values(): CAAnimationValue[] | null;
  set values(value: CAAnimationValueInput[] | null);
  /**
   * Moves along this path. **When set, `values` is ignored**.
   *
   * Same as `CAShapeLayer.path`: the object you wrote is returned as is, and a copy is stored.
   */
  get path(): UIBezierPath | null;
  set path(value: UIBezierPath | null);
  /** Where each frame falls in 0…1; the count must match `values`. `null` spaces them evenly. */
  keyTimes: number[] | null;
  /** One curve per **segment**, so the count is `values.length - 1`. */
  timingFunctions: CAMediaTimingFunction[];
  /** Defaults to `'linear'`. */
  calculationMode: CAAnimationCalculationMode;
  /** Defaults to `null` = no rotation. Only meaningful when `path` is set. */
  rotationMode: CAAnimationRotationMode | null;
  /**
   * Only used by `cubic` / `cubicPaced`; each value is in -1…1. Leaving all of them out gives
   * Catmull-Rom.
   */
  tensionValues: number[] | null;
  continuityValues: number[] | null;
  biasValues: number[] | null;
}

/**
 * A spring. A subclass of `CABasicAnimation`, so `fromValue` / `toValue` work as usual; only
 * **how it gets there** is decided by four physical parameters.
 *
 * **`duration` has no effect on it**: to know when it comes to rest, read `settlingDuration`.
 *
 * iOS 17's `initWithPerceptualDuration:bounce:` is not done yet: the construction channel only
 * passes object handles, not scalars. `perceptualDuration` and `bounce` can be read; the system
 * derives them from the current parameters.
 */
declare class CASpringAnimation extends CABasicAnimation {
  constructor();
  static animationWithKeyPath(keyPath: CAAnimationKeyPath): CASpringAnimation;

  /**
   * The mass on the end of the spring; must be greater than 0. Defaults to 1. Larger is heavier and
   * oscillates longer.
   */
  mass: number;
  /** The spring constant; must be greater than 0. Defaults to 100. Larger is faster. */
  stiffness: number;
  /**
   * Damping; must be >= 0. Defaults to 10. Larger oscillates less; large enough, it does not bounce
   * back.
   */
  damping: number;
  /**
   * Initial velocity. Defaults to 0 = at rest. Positive values head toward the end value, negative
   * values the other way.
   */
  initialVelocity: number;
  /**
   * Whether real overdamping is allowed. Defaults to `false`, in which case overdamping is treated
   * as critical damping.
   */
  allowsOverdamping: boolean;

  /** How long the system estimates it takes to oscillate to rest, given the current parameters. */
  readonly settlingDuration: number;
  readonly perceptualDuration: number;
  /**
   * 0 is no bounce (critical damping); larger positive values bounce more; negative values are
   * overdamped.
   */
  readonly bounce: number;
}

/**
 * A group of animations run together. The group's own `duration` / `repeatCount` govern the
 * whole group, and the members' times fall within the group's timeline.
 */
declare class CAAnimationGroup extends CAAnimation {
  constructor();
  animations: CAAnimation[];
}

/**
 * The run loop. There is only `mainRunLoop`: JS runs on the main thread, so `currentRunLoop`
 * always equals it. It is exposed because `CADisplayLink.addToRunLoop` cannot avoid this
 * parameter.
 */
declare class NSRunLoop extends NSObject {
  private constructor();
  static readonly mainRunLoop: NSRunLoop;
}

/**
 * The `tick` event of `CADisplayLink`. Once per frame.
 */
declare class CADisplayLinkEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<CADisplayLinkEvent, 'frame'>>);
  /**
   * The time of this frame, **in seconds** (same as ObjC).
   *
   * Measured from device boot, **not `Date.now()`**; only useful for computing differences.
   */
  readonly frame: {
    readonly timestamp: number;
    readonly duration: number;
    /** The frame to render for. Use this for prediction, not `timestamp`. */
    readonly targetTimestamp: number;
  };
}

/** The event object for each event name on a display link. */
interface CADisplayLinkEventMap {
  'tick': CADisplayLinkEvent;
}

/**
 * A callback synchronized with the screen refresh.
 *
 * ```js
 * const link = new CADisplayLink();
 * link.addEventListener('tick', (e) => {
 *   box.layer.position = next(e.frame);
 * });
 * link.addToRunLoop(NSRunLoop.mainRunLoop, { forMode: 'common' });
 * // when no longer needed
 * link.invalidate();
 * ```
 *
 * **Both gates must be open**: a listener must be attached and `addToRunLoop` called; without
 * either, nothing is dispatched.
 *
 * For everyday animation **prefer `CAAnimation`**: it runs in the render server and keeps going
 * when the main thread stalls; a display link needs JS on every frame and drops frames as soon
 * as the main thread is busy. It is the escape hatch for what Core Animation cannot express:
 * following the finger, depending on live data, custom physics.
 */
declare class CADisplayLink extends NSObject {
  constructor();
  addEventListener<K extends keyof CADisplayLinkEventMap>(
    type: K,
    callback: ((event: CADisplayLinkEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof CADisplayLinkEventMap>(
    type: K,
    callback: ((event: CADisplayLinkEventMap[K]) => void) | null,
  ): void;

  /** Without `forMode` it is `'default'`, which pauses during scrolling. */
  addToRunLoop(runLoop: NSRunLoop, options?: { forMode?: NSRunLoopMode }): void;
  removeFromRunLoop(runLoop: NSRunLoop, options?: { forMode?: NSRunLoopMode }): void;
  /**
   * Removes it from all modes. Once removed it can never start again; create a new one with `new`.
   */
  invalidate(): void;

  /** Seconds. Measured from device boot, not `Date.now()`. */
  readonly timestamp: number;
  readonly duration: number;
  /** The frame to render for. Use this for prediction. */
  readonly targetTimestamp: number;
  /** Pausing is not removing: it stays on the run loop and resumes when set back to `false`. */
  isPaused: boolean;
  /** Defaults to three zeros = follow the hardware. */
  get preferredFrameRateRange(): CAFrameRateRange;
  set preferredFrameRateRange(value: CAFrameRateRangeLike);
}
