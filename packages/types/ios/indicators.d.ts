// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Two views that show "in progress": the spinner and the progress bar.

/**
 * The size of the spinner.
 *
 * - `'medium'`: 20 × 20 pt
 * - `'large'`: 37 × 37 pt
 *
 * ObjC's other three values (`whiteLarge` / `white` / `gray`) are deprecated since iOS 13 and
 * not bound.
 */
type UIActivityIndicatorViewStyle = 'medium' | 'large';

/**
 * The progress bar's style, which decides its height.
 *
 * - `'default'`: 4 pt tall
 * - `'bar'`: thinner, for use in toolbars
 */
type UIProgressViewStyle = 'default' | 'bar';

/**
 * A spinner: shown while something is in progress but how long it will take is unknown.
 *
 * **A new spinner is hidden**; it appears and starts spinning only when `startAnimating()` is
 * called, and stops and hides when `stopAnimating()` is called.
 *
 * A new spinner's `frame` is 0 × 0. When positioning with Auto Layout, no width or height is
 * needed: it provides its own size from its style; when positioning with `frame`, call
 * `sizeToFit()` once.
 *
 * ```js
 * const spinner = new UIActivityIndicatorView();
 * spinner.startAnimating();
 * // ...the work is done
 * spinner.stopAnimating();
 * ```
 *
 * It is not a control and has no events.
 */
declare class UIActivityIndicatorView extends UIView {
  constructor();
  /**
   * Defaults to `'medium'`. Changing the style only changes the size it wants
   * (`intrinsicContentSize`); `frame` does not change with it, and neither does the color.
   */
  activityIndicatorViewStyle: UIActivityIndicatorViewStyle;
  /**
   * Defaults to `true`: hidden when not spinning (it writes `isHidden` itself). `false`: stays on
   * screen after stopping, as a still spinner.
   *
   * Changing it takes effect immediately: writing `false` while not spinning shows it right away,
   * and writing `true` again hides it right away.
   */
  hidesWhenStopped: boolean;
  /**
   * The spinner's color. Defaults to `'secondaryLabel'`. Always has a value when read; writing
   * `null` goes back to the default color.
   */
  get color(): string;
  set color(value: ColorValue | null);
  /** Whether it is spinning. Changed only by `startAnimating()` / `stopAnimating()`. */
  readonly isAnimating: boolean;
  /**
   * Starts spinning. When `hidesWhenStopped` is `true`, also shows it. No effect if already
   * spinning.
   */
  startAnimating(): void;
  /** Stops. When `hidesWhenStopped` is `true`, also hides it. No effect if not spinning. */
  stopAnimating(): void;
}

/**
 * A progress bar: how much of something is done. A horizontal line whose left part is the
 * completed portion.
 *
 * The height is decided by the style (`'default'` is 4 pt); **writing `frame` cannot change the
 * height**, only the width takes effect. For a thicker progress bar, add a height constraint.
 *
 * ```js
 * const bar = new UIProgressView();
 * bar.progress = 0.25;
 * bar.setProgress(0.5, { animated: true });
 * ```
 *
 * It is not a control: it cannot be dragged and has no events.
 */
declare class UIProgressView extends UIView {
  constructor();
  /** Defaults to `'default'`. */
  progressViewStyle: UIProgressViewStyle;
  /**
   * The fraction completed, 0 to 1. Defaults to 0. Values below 0 count as 0 and above 1 as 1,
   * without throwing.
   *
   * It is stored as a 32-bit float: writing `0.3` reads back as `0.30000001192092896`
   * (`Math.fround(0.3)`). To compare, compare with the result of `Math.fround()`.
   *
   * Writing this property does not animate; for animation use `setProgress()`.
   */
  progress: number;
  /**
   * Changes the progress. With `animated` `true` the bar slides to the new position; when omitted
   * or `false` it jumps there.
   *
   * When animated, the `progress` property holds the new value right away, not a value halfway
   * through the slide.
   */
  setProgress(progress: number, options?: { animated?: boolean }): void;
  /**
   * The color of the completed portion. Defaults to `null`: not set separately, using the system
   * default color.
   *
   * Mutually exclusive with `progressImage`: writing a color makes `progressImage` `null`.
   */
  get progressTintColor(): string | null;
  set progressTintColor(value: ColorValue | null);
  /**
   * The color of the remaining portion. Defaults to `null`: not set separately, using the system
   * default color.
   *
   * Mutually exclusive with `trackImage`: writing a color makes `trackImage` `null`.
   */
  get trackTintColor(): string | null;
  set trackTintColor(value: ColorValue | null);
  /**
   * The image used for the completed portion. Defaults to `null`.
   *
   * Mutually exclusive with `progressTintColor`: writing an image makes `progressTintColor`
   * `null`.
   */
  progressImage: UIImage | null;
  /**
   * The image used for the remaining portion. Defaults to `null`.
   *
   * Mutually exclusive with `trackTintColor`: writing an image makes `trackTintColor` `null`.
   */
  trackImage: UIImage | null;
}
