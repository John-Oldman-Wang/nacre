// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// UIViewPropertyAnimator: a view animation that can be paused, scrubbed, reversed and continued,
// with the members of the UIViewAnimating and UIViewImplicitlyAnimating protocols. Its timing
// curves (UICubicTimingParameters, UISpringTimingParameters) and the CGVector struct.

/** The speed curves UIKit has built in. */
type UIViewAnimationCurve = 'easeInOut' | 'easeIn' | 'easeOut' | 'linear';

/**
 * Where an animator is in its life.
 *
 * | Value | Meaning |
 * | --- | --- |
 * | `inactive` | Not animating. A new animator, or one that has finished |
 * | `active` | Started or paused. The views show the animation |
 * | `stopped` | Stopped with `stopAnimation(false)`; waiting for `finishAnimationAtPosition()` |
 */
type UIViewAnimatingState = 'inactive' | 'active' | 'stopped';

/** Where an animation ended: at its end values, at its start values, or where it was. */
type UIViewAnimatingPosition = 'end' | 'start' | 'current';

/**
 * What kind of curve a timing-parameters object describes.
 *
 * | Value | Meaning |
 * | --- | --- |
 * | `builtin` | One of the built-in curves (`animationCurve`) |
 * | `cubic` | A cubic Bézier given by two control points |
 * | `spring` | A spring |
 * | `composed` | A cubic curve and a spring together |
 */
type UITimingCurveType = 'builtin' | 'cubic' | 'spring' | 'composed';

/** A timing curve: what `UIViewPropertyAnimator` takes as `timingParameters`. */
type UITimingCurveProvider = UICubicTimingParameters | UISpringTimingParameters;

/**
 * A 2D vector. Fields are read-only; writing one throws `TypeError`.
 *
 * When writing, a plain object with both fields also works: `{ dx: 0, dy: 2 }`.
 */
declare class CGVector {
  /** Omitted fields are 0. */
  constructor(dx?: number, dy?: number);
  readonly dx: number;
  readonly dy: number;
}
type CGVectorLike = CGVector | { dx: number; dy: number };

/**
 * A timing curve: one of the built-in curves, or a cubic Bézier with two control points.
 *
 * ```js
 * const easeIn = new UICubicTimingParameters({ animationCurve: 'easeIn' });
 * const custom = new UICubicTimingParameters({
 *   controlPoint1: { x: 0.2, y: 0.8 },
 *   controlPoint2: { x: 0.4, y: 1 },
 * });
 * ```
 *
 * The values are fixed when it is created; every property is read-only.
 */
declare class UICubicTimingParameters extends NSObject {
  /**
   * Without options it is the system's default curve.
   *
   * @throws {TypeError} `animationCurve` is not one of the four names; `animationCurve` is given
   * together with control points; only one control point is given; a control point is not a
   * point.
   */
  constructor(
    options?:
      | { animationCurve?: UIViewAnimationCurve }
      | { controlPoint1: CGPointLike; controlPoint2: CGPointLike },
  );
  /**
   * The built-in curve it was created with. `null` when it was created from control points, or
   * without options (the system's default curve is none of the four).
   */
  readonly animationCurve: UIViewAnimationCurve | null;
  /** The first control point. The curve runs from (0, 0) to (1, 1). */
  readonly controlPoint1: CGPoint;
  /** The second control point. */
  readonly controlPoint2: CGPoint;

  // ---- From UITimingCurveProvider ----
  readonly timingCurveType: UITimingCurveType;
  readonly cubicTimingParameters: UICubicTimingParameters | null;
  readonly springTimingParameters: UISpringTimingParameters | null;
}

/**
 * A spring timing curve. Three ways to describe it; give one of them, or nothing for the system's
 * default spring:
 *
 * ```js
 * new UISpringTimingParameters({ dampingRatio: 0.7 });
 * new UISpringTimingParameters({ duration: 0.5, bounce: 0.2 });
 * new UISpringTimingParameters({ mass: 1, stiffness: 100, damping: 10 });
 * ```
 *
 * `initialVelocity` can go with any of them. It is relative: 1 means "the whole distance of the
 * animation per second". To continue a drag, divide the finger's speed (pt/s) by the distance
 * still to go (pt).
 */
declare class UISpringTimingParameters extends NSObject {
  /**
   * @throws {TypeError} The members of one description are not all given (`mass`, `stiffness`
   * and `damping` go together, so do `duration` and `bounce`); two descriptions are mixed;
   * `initialVelocity` is given without a description; a value is not a number.
   * @throws {RangeError} The system rejects the values.
   */
  constructor(
    options?:
      | { dampingRatio: number; initialVelocity?: CGVectorLike }
      | { mass: number; stiffness: number; damping: number; initialVelocity?: CGVectorLike }
      | { duration: number; bounce: number; initialVelocity?: CGVectorLike },
  );
  /** The velocity at the start, relative to the whole distance. Defaults to (0, 0). */
  readonly initialVelocity: CGVector;

  // ---- From UITimingCurveProvider ----
  readonly timingCurveType: UITimingCurveType;
  readonly cubicTimingParameters: UICubicTimingParameters | null;
  readonly springTimingParameters: UISpringTimingParameters | null;
}

/**
 * The `finish` event of `UIViewPropertyAnimator`. The animator has finished and is `inactive`.
 */
declare class UIViewAnimatingEvent extends Event {
  /** @throws {TypeError} `position` is missing or not one of the three names. */
  constructor(type: string, init: EventInit & { position: UIViewAnimatingPosition });
  /**
   * Where it finished: `'end'` (ran to the end, or `finishAnimationAtPosition('end')`),
   * `'start'` (ran backwards to the start), or `'current'` (finished where it was).
   */
  readonly position: UIViewAnimatingPosition;
}

/** The event object for each event name on an animator. */
interface UIViewPropertyAnimatorEventMap {
  /**
   * The animator finished and is now `inactive`. Fires once per run: start the animator again
   * and it fires again. Not fired by `stopAnimation(true)`.
   */
  'finish': UIViewAnimatingEvent;
  /**
   * `isRunning` changed. With `pausesOnCompletion` on, this is how to learn it reached the end:
   * no `finish` comes, `isRunning` becomes `false` and `state` stays `'active'`.
   */
  'runningchange': Event;
}

/**
 * An animation of view properties that you can control while it runs: pause it, scrub it to any
 * point (`fractionComplete`), reverse it, and continue it with a new curve. The usual use is an
 * interactive transition that follows the finger.
 *
 * ```js
 * const animator = new UIViewPropertyAnimator(0.4, {
 *   curve: 'easeInOut',
 *   animations() { drawer.transform = CGAffineTransform.identity; },
 * });
 * animator.addEventListener('finish', (e) => {
 *   if (e.position === 'start') console.log('Closed again');
 * });
 * animator.startAnimation();
 * ```
 *
 * The functions given as `animations` are **kept, not run**, until the animator starts; they then
 * run inside the call that starts it (`startAnimation()`, `pauseAnimation()`, writing
 * `fractionComplete`), the same way as in `UIView.animateWithDuration()`.
 *
 * ObjC's completion handler (`addCompletion:`) is the `finish` event. It fires on every run.
 *
 * Calls UIKit does not allow in the animator's current state throw `InvalidStateError`
 * (`DOMException`).
 */
declare class UIViewPropertyAnimator extends NSObject {
  /**
   * Creates an animator that is not running.
   *
   * The curve is given in one of four ways: `timingParameters`, `curve`, `controlPoint1` with
   * `controlPoint2`, or `dampingRatio`. Without any of them it is `curve: 'easeInOut'`.
   *
   * @param duration how long the animation lasts, in **seconds**.
   * @throws {TypeError} `duration` is not a number; more than one way of giving the curve; only
   * one control point; `curve` is not one of the four names; `timingParameters` is not a timing
   * curve; `animations` is not a function.
   * @throws {RangeError} `duration` is negative.
   */
  constructor(
    duration: number,
    options?: {
      /** A curve object: a `UICubicTimingParameters` or a `UISpringTimingParameters`. */
      timingParameters?: UITimingCurveProvider;
      /** One of the built-in curves. */
      curve?: UIViewAnimationCurve;
      /** A cubic Bézier's first control point. Give it together with `controlPoint2`. */
      controlPoint1?: CGPointLike;
      controlPoint2?: CGPointLike;
      /** A spring's damping ratio, 0 to 1: 1 does not bounce, smaller bounces more. */
      dampingRatio?: number;
      /** Kept until the animator starts; the same as calling `addAnimations()`. */
      animations?: () => void;
    },
  );
  addEventListener<K extends keyof UIViewPropertyAnimatorEventMap>(
    type: K,
    callback: ((this: UIViewPropertyAnimator, event: UIViewPropertyAnimatorEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof UIViewPropertyAnimatorEventMap>(
    type: K,
    callback: ((this: UIViewPropertyAnimator, event: UIViewPropertyAnimatorEventMap[K]) => void) | null,
  ): void;

  /**
   * Creates an animator and starts it right away; `animations` runs inside this call.
   *
   * Inside the `animations` of another animation it takes that animation's duration and curve,
   * unless `options` says otherwise.
   *
   * @param duration in **seconds**.
   * @throws {TypeError} `animations` is not a function; an option name is not recognized. An
   * exception thrown inside `animations` is rethrown to the caller as-is.
   * @throws {RangeError} `duration` or `delay` is negative.
   */
  static runningPropertyAnimatorWithDuration(
    duration: number,
    options: {
      /** Runs inside this call. */
      animations: () => void;
      /** How long to wait before starting, in **seconds**. Defaults to 0. */
      delay?: number;
      /** The curve and other options, the same as `UIView.animateWithDuration()`. */
      options?: readonly UIViewAnimationOptions[];
    },
  ): UIViewPropertyAnimator;

  /** The curve it was created with. A copy: not the object passed as `timingParameters`. */
  readonly timingParameters: UITimingCurveProvider | null;
  /** Seconds. */
  readonly duration: number;
  /** Seconds. 0 unless it was started with `startAnimationAfterDelay()`. */
  readonly delay: number;
  /**
   * Defaults to `true`: the animating views respond to touches.
   * Can only be written while `state` is `'inactive'`; otherwise it throws `InvalidStateError`.
   */
  isUserInteractionEnabled: boolean;
  /** Defaults to `false`. `true`: touches hit the views where they are on screen mid-animation. */
  isManualHitTestingEnabled: boolean;
  /**
   * Defaults to `true`: it can be paused, scrubbed, reversed and stopped. `false`: it only runs
   * from start to end. Can only be written while `state` is `'inactive'`; otherwise it throws
   * `InvalidStateError`.
   */
  isInterruptible: boolean;
  /**
   * Defaults to `true`: while paused, `fractionComplete` moves the views in a straight line.
   * `false`: it follows the curve.
   */
  scrubsLinearly: boolean;
  /**
   * Defaults to `false`. `true`: at the end it stays `'active'` and paused instead of finishing,
   * so it can be reversed or scrubbed again; no `finish` comes, `runningchange` does.
   */
  pausesOnCompletion: boolean;
  /** Defaults to `false`. `true`: pending layout and trait updates are applied as the animation begins and ends. */
  flushUpdates: boolean;

  // ---- From UIViewAnimating ----
  /** Changes with each call; when it finishes by itself it becomes `'inactive'` (see `finish`). */
  readonly state: UIViewAnimatingState;
  /** Whether it is moving now. `false` while paused, stopped or inactive. See `runningchange`. */
  readonly isRunning: boolean;
  /** Whether it runs backwards, towards the start values. */
  isReversed: boolean;
  /**
   * How far along it is, 0 to 1. Write it while paused to scrub. It changes every frame while
   * running, with no event for that; read it when needed (from a `CADisplayLink` for per-frame
   * work).
   */
  fractionComplete: number;
  /**
   * Starts or resumes it. If it has not started yet, the kept `animations` run inside this call.
   * An exception thrown inside them is rethrown to the caller as-is.
   */
  startAnimation(): void;
  /**
   * Starts it after `delay` **seconds**.
   * @throws {RangeError} `delay` is negative.
   */
  startAnimationAfterDelay(delay: number): void;
  /** Pauses it. If it has not started yet, it becomes `'active'` and paused at the beginning. */
  pauseAnimation(): void;
  /**
   * Stops it where it is.
   *
   * @param withoutFinishing `true`: it becomes `'inactive'` right away, the views keep the values
   * they show now, and **no `finish` event** comes. `false`: it becomes `'stopped'`; call
   * `finishAnimationAtPosition()` next.
   */
  stopAnimation(withoutFinishing: boolean): void;
  /**
   * Finishes a stopped animator: the views jump to the end values, the start values, or stay
   * where they are. Then it is `'inactive'` and `finish` comes.
   *
   * @throws {InvalidStateError} `state` is not `'stopped'`.
   * @throws {TypeError} `finalPosition` is not one of the three names.
   */
  finishAnimationAtPosition(finalPosition: UIViewAnimatingPosition): void;

  // ---- From UIViewImplicitlyAnimating ----
  /**
   * Adds view changes to animate. Kept until it starts; if it is already running they are
   * animated from where the views are now.
   *
   * @param options.delayFactor 0 to 1: these changes start after this fraction of the duration.
   * Defaults to 0.
   * @throws {TypeError} `animation` is not a function; `delayFactor` is not a number.
   * @throws {RangeError} `delayFactor` is outside 0 to 1.
   */
  addAnimations(animation: () => void, options?: { delayFactor?: number }): void;
  /**
   * Continues a paused animator with a new curve, for example a spring after the finger lifts.
   *
   * @param parameters the new curve; `null` keeps the original one.
   * @param options.durationFactor the remaining time, as a multiple of `duration`: it continues
   * from where it is and takes `durationFactor * duration` seconds to finish.
   * @throws {TypeError} `parameters` is not a timing curve or `null`; `durationFactor` is missing
   * or not a number.
   * @throws {RangeError} `durationFactor` is negative.
   */
  continueAnimationWithTimingParameters(
    parameters: UITimingCurveProvider | null,
    options: { durationFactor: number },
  ): void;
}
