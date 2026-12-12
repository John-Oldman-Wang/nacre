// Interactive control of window insets animations (the keyboard and system bars):
// WindowInsetsController.controlWindowInsetsAnimation() and WindowInsetsAnimationController.

interface WindowInsetsAnimationControlOptions {
  /**
   * Duration in milliseconds when finished with a curve, or `-1` / `null` for gesture-driven
   * (infinite) control. Defaults to `-1`.
   */
  duration?: number | null;
  /** Interpolation curve used when finishing, or `null` for linear. Defaults to `null`. */
  interpolator?: BaseInterpolator | null;
  /** Aborting before ready rejects the Promise; aborting while active cancels the control session. */
  signal?: AbortSignal | null;
}

interface InsetsLike {
  left?: number;
  top?: number;
  right?: number;
  bottom?: number;
}

interface WindowInsetsAnimationControllerEventMap {
  /** The control session finished via `finish()`. */
  'finish': Event;
  /** The control session was cancelled by the system or an `AbortSignal`. */
  'cancel': Event;
}

/**
 * Interactive controller for a window insets animation (such as dragging the keyboard frame by
 * frame). Provided by `WindowInsetsController.controlWindowInsetsAnimation()`; JS cannot `new` it.
 */
declare class WindowInsetsAnimationController extends EventTarget {
  private constructor();
  /** Which kinds of insets this controller is animating. Frozen. */
  readonly types: readonly WindowInsetsType[];
  /** Insets in dp when the controlled windows are fully shown. */
  readonly shownStateInsets: Insets;
  /** Insets in dp when the controlled windows are completely hidden. */
  readonly hiddenStateInsets: Insets;
  /** Current insets in dp. */
  readonly currentInsets: Insets;
  /** Current alpha (0 to 1). */
  readonly currentAlpha: number;
  /** Current animation fraction (0 to 1). */
  readonly currentFraction: number;
  /** Whether the controller is still active (not finished and not cancelled). */
  readonly isReady: boolean;
  /** Whether `finish()` has completed the session. */
  readonly isFinished: boolean;
  /** Whether the session was cancelled. */
  readonly isCancelled: boolean;
  /** Whether the controller was granted despite zero shown and hidden insets. */
  readonly hasZeroInsetsException: boolean;

  /**
   * Updates the controlled insets (in dp), opacity (`0`–`1`, defaults to `1`), and animation
   * fraction (`0`–`1`, defaults to `0`). Throws `InvalidStateError` if finished or cancelled.
   */
  setInsetsAndAlpha(insets: Insets | InsetsLike, alpha?: number, fraction?: number): void;

  /**
   * Ends interactive control and animates/snaps to the shown (`true`) or hidden (`false`) state.
   * Throws `InvalidStateError` if already finished or cancelled.
   */
  finish(shown: boolean): void;

  addEventListener<K extends keyof WindowInsetsAnimationControllerEventMap>(
    type: K,
    callback: ((event: WindowInsetsAnimationControllerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof WindowInsetsAnimationControllerEventMap>(
    type: K,
    callback: ((event: WindowInsetsAnimationControllerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface WindowInsetsController {
  /**
   * Requests interactive frame-by-frame control over the given inset types (`'ime'`,
   * `'statusBars'`, `'navigationBars'`, `'captionBar'`, `'systemBars'`).
   */
  controlWindowInsetsAnimation(
    types: readonly WindowInsetsType[],
    options?: WindowInsetsAnimationControlOptions | null,
  ): Promise<WindowInsetsAnimationController>;
}
