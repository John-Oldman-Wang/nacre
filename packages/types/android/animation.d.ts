// Animation: interpolators (the BaseInterpolator family), Animator / ValueAnimator /
// ObjectAnimator, view.animate(); the global requestAnimationFrame / cancelAnimationFrame; the
// system's animation duration scale (application.animatorDurationScale).
//
// Interpolators take their optional parameters as an options object and cannot be changed once
// created. Animators are created with options; their settings are states that read back what was
// written, and they can be played again, so ending is an event. view.animate() is the one-shot
// form: it returns a Promise.
//
// View properties an animation changes are states the system also changes: while attached they read
// the system's value (midway, an intermediate value); when the animation ends the value JS reads is
// the end value if it completed, or the value at that moment if it was interrupted.
//
// Lengths are dp, durations milliseconds, angles degrees; an infinite count is `Infinity`.

/** `animator.repeatMode`, following ValueAnimator's RESTART and REVERSE. */
type RepeatMode = 'restart' | 'reverse';

// ---- Interpolators ----

/**
 * Maps progress in time to progress in value. Abstract: create one of its subclasses
 * (`LinearInterpolator`, `PathInterpolator`…). A JS class extending it directly cannot be
 * constructed either.
 */
declare abstract class BaseInterpolator {
  /**
   * Progress in time (0 to 1) → progress in value. The result may go outside 0 to 1 (overshoot,
   * anticipation).
   */
  getInterpolation(input: number): number;
}

/** Constant speed. */
declare class LinearInterpolator extends BaseInterpolator {
  constructor();
}

/** Starts slowly and speeds up. */
declare class AccelerateInterpolator extends BaseInterpolator {
  constructor(options?: {
    /** Larger is steeper: the curve is t^(2 × factor). Defaults to `1`. */
    factor?: number;
  });
}

/** Starts quickly and slows down. */
declare class DecelerateInterpolator extends BaseInterpolator {
  constructor(options?: {
    /** Larger is steeper: the curve is 1 − (1 − t)^(2 × factor). Defaults to `1`. */
    factor?: number;
  });
}

/** Speeds up, then slows down (a half cosine). */
declare class AccelerateDecelerateInterpolator extends BaseInterpolator {
  constructor();
}

/** Goes back a little first, then forward. */
declare class AnticipateInterpolator extends BaseInterpolator {
  constructor(options?: {
    /** How far it goes back; 0 is none. Defaults to `2`. */
    tension?: number;
  });
}

/** Goes past the end, then comes back. */
declare class OvershootInterpolator extends BaseInterpolator {
  constructor(options?: {
    /** How far it goes past; 0 is none. Defaults to `2`. */
    tension?: number;
  });
}

/** Goes back a little first, past the end, then comes back. */
declare class AnticipateOvershootInterpolator extends BaseInterpolator {
  constructor(options?: {
    /** How far it goes back and past. Defaults to `2`. */
    tension?: number;
    /** Multiplies `tension`. Defaults to `1.5`. */
    extraTension?: number;
  });
}

/** Bounces at the end. */
declare class BounceInterpolator extends BaseInterpolator {
  constructor();
}

/** Repeats a sine wave: sin(2π × cycles × t). */
declare class CycleInterpolator extends BaseInterpolator {
  /** `cycles`: how many cycles. Required. */
  constructor(cycles: number);
}

/**
 * A cubic Bézier curve from (0, 0) to (1, 1), the same as CSS `cubic-bezier()`.
 *
 * ```js
 * const ease = new PathInterpolator({ x1: 0.4, y1: 0, x2: 0.2, y2: 1 });
 * ```
 */
declare class PathInterpolator extends BaseInterpolator {
  /**
   * The two control points, all required. `x1` and `x2` must be within 0 to 1 (otherwise a
   * `RangeError`); `y1` and `y2` can be anything.
   */
  constructor(options: { x1: number; y1: number; x2: number; y2: number });
}

// ---- Animator, ValueAnimator, ObjectAnimator ----

/** The event object for each event name on an animator. None is cancelable. */
interface AnimatorEventMap {
  /** A run started. */
  'start': Event;
  /** A run ended: completed, jumped to the end, or canceled (after `cancel`). */
  'end': Event;
  /** The run was canceled; `end` follows. */
  'cancel': Event;
  /** A repeat started. */
  'repeat': Event;
  'pause': Event;
  'resume': Event;
  /** A new frame's value; read `animatedValue`. */
  'update': Event;
}

/**
 * Plays an animation. Abstract: create a `ValueAnimator` or an `ObjectAnimator`. An animator can be
 * played again; each run ends with `end`.
 */
declare abstract class Animator extends EventTarget {
  /** Plays from the start. */
  start(): void;
  /** Stops at the current value; dispatches `cancel`, then `end`. */
  cancel(): void;
  /** Jumps to the end value; dispatches `end` (after `start` if it had not started). */
  end(): void;
  pause(): void;
  resume(): void;

  addEventListener<K extends keyof AnimatorEventMap>(
    type: K,
    callback: ((event: AnimatorEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof AnimatorEventMap>(
    type: K,
    callback: ((event: AnimatorEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

/** The options of `new ValueAnimator()`; each is also a property of the same name. */
interface ValueAnimatorOptions {
  /**
   * Required. The values to animate through (at least one): all numbers, or all CSS color strings
   * (a color animation).
   */
  values: readonly number[] | readonly string[];
  /** In ms. Defaults to `300`. */
  duration?: number;
  /** In ms. Defaults to `0`. */
  startDelay?: number;
  /** `null` is Android's default curve (speeds up, then slows down). Defaults to `null`. */
  interpolator?: BaseInterpolator | null;
  /**
   * How many times it repeats after the first run; `Infinity` repeats until canceled. Defaults to
   * `0`.
   */
  repeatCount?: number;
  /** Defaults to `'restart'`. */
  repeatMode?: RepeatMode;
}

/**
 * Animates a value through a list of numbers or colors; read it in `update`.
 *
 * ```js
 * const fade = new ValueAnimator({ values: [0, 1], duration: 200 });
 * fade.addEventListener('update', () => {
 *   const value = fade.animatedValue;
 *   if (typeof value === 'number') label.alpha = value;
 * });
 * fade.start();
 * ```
 */
declare class ValueAnimator extends Animator {
  constructor(options: ValueAnimatorOptions);
  /**
   * The values to animate through: all numbers, or all CSS color strings. Frozen; reads back as
   * written.
   */
  values: readonly number[] | readonly string[];
  /** In ms. Defaults to `300`. */
  duration: number;
  /** In ms. Defaults to `0`. */
  startDelay: number;
  /** `null` is Android's default curve (speeds up, then slows down). Defaults to `null`. */
  interpolator: BaseInterpolator | null;
  /**
   * How many times it repeats after the first run; `Infinity` repeats until canceled. Defaults to
   * `0`.
   */
  repeatCount: number;
  /** Defaults to `'restart'`. */
  repeatMode: RepeatMode;
  /** Plays backward to the start. */
  reverse(): void;
  /**
   * The current value: a number, or a CSS color string (`'#rrggbb'` / `'#rrggbbaa'`) for a color
   * animation. `null` before it is computed.
   */
  readonly animatedValue: number | string | null;
  /** The current progress after the interpolator. */
  readonly animatedFraction: number;
  /** Where it is in a run, in ms, not counting the delay. Writing it jumps there. */
  currentPlayTime: number;
  /** Playing now (after the delay). */
  readonly isRunning: boolean;
  /** Started and not ended (including during the delay). */
  readonly isStarted: boolean;
  readonly isPaused: boolean;
}

/** The view properties an `ObjectAnimator` can animate. */
type ObjectAnimatorPropertyName =
  | 'alpha'
  | 'translationX'
  | 'translationY'
  | 'translationZ'
  | 'scaleX'
  | 'scaleY'
  | 'rotation'
  | 'rotationX'
  | 'rotationY'
  | 'elevation'
  | 'scrollX'
  | 'scrollY';

/** The options of `new ObjectAnimator()`; each is also a property of the same name. */
interface ObjectAnimatorOptions extends ValueAnimatorOptions {
  /** Required. The view whose property it animates. */
  target: View;
  /** Required. */
  propertyName: ObjectAnimatorPropertyName;
  /**
   * Required. Numbers in the property's unit (lengths in dp, angles in degrees, `alpha` within 0 to
   * 1). With one value it animates from the current value to it.
   */
  values: readonly number[];
  /**
   * Cancel another `ObjectAnimator` running on the same target and property when this starts.
   * Defaults to `false`.
   */
  autoCancel?: boolean;
}

/**
 * Animates one property of one view.
 *
 * ```js
 * const slide = new ObjectAnimator({
 *   target: card,
 *   propertyName: 'translationX',
 *   values: [0, 40],
 * });
 * slide.start();
 * ```
 *
 * The target must be attached when a run starts (`start()`, `end()`, `reverse()`, writing
 * `currentPlayTime`); otherwise they throw an `InvalidStateError` `DOMException`. When the target
 * leaves its activity, the run is canceled.
 */
declare class ObjectAnimator extends ValueAnimator {
  constructor(options: ObjectAnimatorOptions);
  /** The view whose property it animates. */
  target: View;
  propertyName: ObjectAnimatorPropertyName;
  /** Numbers in the property's unit. Frozen; reads back as written. */
  values: readonly number[];
  /**
   * Cancel another `ObjectAnimator` running on the same target and property when this starts.
   * Defaults to `false`.
   */
  autoCancel: boolean;
  /** The current value in the property's unit. `null` before it is computed. */
  readonly animatedValue: number | null;
}

// ---- view.animate() ----

/** The end values for `view.animate()`. Lengths in dp, angles in degrees. */
interface ViewAnimateValues {
  /** 0 to 1. */
  alpha?: number;
  translationX?: number;
  translationY?: number;
  translationZ?: number;
  scaleX?: number;
  scaleY?: number;
  rotation?: number;
  rotationX?: number;
  rotationY?: number;
}

interface ViewAnimateOptions {
  /** In ms. Defaults to `300`. */
  duration?: number;
  /** How long to wait before starting, in ms. Defaults to `0`. */
  delay?: number;
  /** `null` is Android's default curve (speeds up, then slows down). Defaults to `null`. */
  interpolator?: BaseInterpolator | null;
  /** Aborting it interrupts the animation. */
  signal?: AbortSignal;
}

interface View {
  /**
   * Animates these properties along `interpolator` toward `to` (ending at the curve's endpoint).
   *
   * Fulfills with `true` when it completes, and with `false` when it is interrupted: every property
   * taken over by a later `animate()`, `signal` aborted, or the view leaving its activity. A
   * property taken over by a later call stops here while the rest keep going. Rejects with an
   * `InvalidStateError` `DOMException` while the view is free, with a `TypeError` for a value of
   * the wrong type, and with a `RangeError` for one out of range.
   */
  animate(to: ViewAnimateValues, options?: ViewAnimateOptions): Promise<boolean>;
}

// ---- requestAnimationFrame ----

/**
 * Calls `callback` once before the next frame is drawn, with that frame's time (the clock of
 * `performance.now()`, ms). Callbacks requested inside a callback run at the frame after. Returns
 * an id for `cancelAnimationFrame()`.
 */
declare function requestAnimationFrame(callback: (time: number) => void): number;

/** Cancels a callback requested with `requestAnimationFrame()`. An unknown id does nothing. */
declare function cancelAnimationFrame(handle: number): void;

// ---- The animation duration scale ----

interface ApplicationEventMap {
  /** The user changed the animation duration scale; read `application.animatorDurationScale`. */
  'animatordurationscalechange': Event;
}

interface Application {
  /**
   * The system's animation duration scale ("Animator duration scale" in developer options; 0 when
   * "Remove animations" is on). Animations last this many times their duration; at 0 they end as
   * soon as they start. Changes come with `animatordurationscalechange`.
   */
  readonly animatorDurationScale: number;
}
