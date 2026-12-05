// Insets that follow the keyboard animation frame by frame: four events on the activity
// (windowinsetsanimationprepare, …start, …progress, …end) and the WindowInsetsAnimation they carry;
// and whether the system pushes the window up when the keyboard appears (activity.softInputAdjust).
//
// All four events are dispatched synchronously and cannot be canceled: view properties changed in a
// listener are drawn in the same frame as the keyboard. For one animation the order is prepare,
// windowinsetschange (already with the final insets), start, progress once per frame, end. Once
// prepare arrives, the insets this time are driven by the animation: follow the progress events
// rather than windowinsetschange.

/**
 * The kinds of window insets, Java's WindowInsets.Type method names. `'systemOverlays'` only on
 * Android 14 and later.
 */
type WindowInsetsType =
  | 'statusBars'
  | 'navigationBars'
  | 'captionBar'
  | 'ime'
  | 'systemGestures'
  | 'mandatorySystemGestures'
  | 'tappableElement'
  | 'displayCutout'
  | 'systemOverlays';

/**
 * One insets animation, such as the keyboard showing or hiding. The system creates it; JS cannot
 * `new` it. The same animation is the same object in all its events.
 */
declare class WindowInsetsAnimation {
  private constructor();
  /** Which kinds of insets are animating. Frozen. */
  readonly types: readonly WindowInsetsType[];
  /**
   * The duration, in milliseconds. `null` when it follows a finger and has no fixed length (such as
   * hiding the keyboard with the back gesture).
   */
  readonly duration: number | null;
  /**
   * The smallest insets these kinds reach during the animation (for the keyboard, a bottom of 0).
   * `null` until `windowinsetsanimationstart`.
   */
  readonly lowerBound: Insets | null;
  /**
   * The largest insets these kinds reach during the animation (for the keyboard, its height).
   * `null` until `windowinsetsanimationstart`.
   */
  readonly upperBound: Insets | null;
  /** How far along by time, 0 to 1, as of the latest event. */
  readonly fraction: number;
  /** How far along by the system's curve, 0 to 1, as of the latest event. */
  readonly interpolatedFraction: number;
  /** The opacity of these insets (such as the keyboard), 0 to 1, as of the latest event. */
  readonly alpha: number;
}

interface WindowInsetsAnimationEventInit extends EventInit {
  animation?: WindowInsetsAnimation | null;
}

/** `windowinsetsanimationprepare`, `windowinsetsanimationstart` and `windowinsetsanimationend`. */
declare class WindowInsetsAnimationEvent extends Event {
  constructor(type: string, init?: WindowInsetsAnimationEventInit);
  /** The animation. `null` if not given (the runtime always gives one). */
  readonly animation: WindowInsetsAnimation | null;
}

interface WindowInsetsAnimationProgressEventInit extends EventInit {
  windowInsets?: WindowInsets | null;
  animations?: readonly WindowInsetsAnimation[];
}

/** `windowinsetsanimationprogress`: one frame of the running animations. */
declare class WindowInsetsAnimationProgressEvent extends Event {
  constructor(type: string, init?: WindowInsetsAnimationProgressEventInit);
  /** The insets in this frame. `null` if not given (the runtime always gives them). */
  readonly windowInsets: WindowInsets | null;
  /** The animations running in this frame. Frozen; empty if not given. */
  readonly animations: readonly WindowInsetsAnimation[];
}

interface ActivityEventMap {
  /** An insets animation is about to start; the insets read now are still the starting ones. */
  'windowinsetsanimationprepare': WindowInsetsAnimationEvent;
  /** An insets animation started; its `lowerBound` and `upperBound` are known now. */
  'windowinsetsanimationstart': WindowInsetsAnimationEvent;
  /** One frame of the running insets animations. */
  'windowinsetsanimationprogress': WindowInsetsAnimationProgressEvent;
  /** An insets animation ended. */
  'windowinsetsanimationend': WindowInsetsAnimationEvent;
}

/**
 * Whether the system pushes the window up when the keyboard appears, the adjust part of Java's
 * softInputMode:
 * - `'unspecified'`: the system picks `'resize'` if the activity has a visible scrollable
 *   container, `'pan'` otherwise
 * - `'resize'`: does not push; only the insets change
 * - `'pan'`: pushes the whole activity up so the focused view stays visible
 * - `'nothing'`: does not push
 */
type SoftInputAdjust = 'unspecified' | 'resize' | 'pan' | 'nothing';

interface Activity {
  /**
   * Whether the system pushes the window up when the keyboard appears. Set it to `'resize'` when JS
   * moves out of the keyboard's way itself. Only JS changes it, so there is no change event. After
   * the activity is destroyed it can still be read and written, with no effect. Defaults to
   * `'unspecified'`.
   */
  softInputAdjust: SoftInputAdjust;
}
