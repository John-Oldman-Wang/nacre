// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Value controls: switch, slider, stepper, segmented control, page control, date picker.
// All six are UIControl subclasses; for "the value changed", listen for `change`.

/** The slider's style. `thumbless` has no round thumb; typically used for playback progress. */
type UISliderStyle = 'default' | 'thumbless';

/**
 * The style of the background behind the page control. `automatic` is normally hidden and only
 * appears when a finger presses on it; `prominent` is always shown; `minimal` is never shown.
 */
type UIPageControlBackgroundStyle = 'automatic' | 'prominent' | 'minimal';

/**
 * Which direction the page control's dots run. `natural` follows the system language (left to right
 * for Chinese and English).
 */
type UIPageControlDirection =
  | 'natural' | 'leftToRight' | 'rightToLeft' | 'topToBottom' | 'bottomToTop';

/** How the most recent page change happened: no change yet, a tap, or a drag. */
type UIPageControlInteractionState = 'none' | 'discrete' | 'continuous';

/**
 * What the date picker picks.
 *
 * `countDownTimer` (picking a duration) and `yearAndMonth` only have the wheels style; combining
 * them with `compact` or `inline` throws.
 */
type UIDatePickerMode = 'time' | 'date' | 'dateAndTime' | 'countDownTimer' | 'yearAndMonth';

/**
 * The date picker's style.
 *
 * - `wheels`: several columns of wheels, embedded directly in the page
 * - `compact`: a small button that pops up a calendar when tapped
 * - `inline`: a calendar laid out directly in the page
 * - `automatic`: the system chooses (`compact` on iPhone; `wheels` for countdown and year-month)
 */
type UIDatePickerStyle = 'automatic' | 'wheels' | 'compact' | 'inline';

/**
 * A switch.
 *
 * ```js
 * const sw = new UISwitch();
 * sw.isOn = true;
 * sw.addEventListener('change', () => console.log(sw.isOn));
 * ```
 *
 * Its size is set by the system; writing the width and height of `frame` has no effect.
 */
declare class UISwitch extends UIControl {
  constructor();

  /**
   * Whether it is on or off. Defaults to `false`. Writing it from code does not dispatch `change`.
   */
  isOn: boolean;
  /**
   * The only difference from writing `isOn` is that it can animate. Without `animated` there is no
   * animation.
   */
  setOn(on: boolean, options?: { animated?: boolean }): void;

  /** The track color when on. `null` is the system green. */
  get onTintColor(): string | null;
  set onTintColor(value: ColorValue | null);
  /** The color of the round thumb. `null` is the system default. */
  get thumbTintColor(): string | null;
  set thumbTintColor(value: ColorValue | null);
}

/**
 * A slider: drag to pick a number within a range.
 *
 * ```js
 * const slider = new UISlider();
 * slider.maximumValue = 100;
 * slider.value = 40;
 * slider.addEventListener('change', () => console.log(slider.value));
 * ```
 *
 * The three values are 32-bit floats natively: writing 0.3 reads back as 0.30000001192092896.
 */
declare class UISlider extends UIControl {
  constructor();

  /** The current value. Defaults to 0. Values outside the range are clamped to the ends. */
  value: number;
  /** Defaults to 0. */
  minimumValue: number;
  /** Defaults to 1. */
  maximumValue: number;
  /** The only difference from writing `value` is that it can animate. */
  setValue(value: number, options?: { animated?: boolean }): void;
  /**
   * `true` (the default): dispatches `change` continuously while dragging;
   * `false`: dispatches once on release.
   */
  isContinuous: boolean;
  sliderStyle: UISliderStyle;

  /** The color of the track to the left of the thumb. `null` is the system default. */
  get minimumTrackTintColor(): string | null;
  set minimumTrackTintColor(value: ColorValue | null);
  /** The color of the track to the right of the thumb. */
  get maximumTrackTintColor(): string | null;
  set maximumTrackTintColor(value: ColorValue | null);
  get thumbTintColor(): string | null;
  set thumbTintColor(value: ColorValue | null);

  /**
   * The image outside the left end of the track (such as a low-volume speaker). Defaults to `null`.
   */
  minimumValueImage: UIImage | null;
  /** The image outside the right end of the track. */
  maximumValueImage: UIImage | null;

  /**
   * Replaces the thumb, left track or right track with an image, set per state, written the same
   * way as `UIButton.setImage`. Throws when `forState` is missing.
   */
  setThumbImage(image: UIImage | null, options: { forState: readonly UIControlStateName[] }): void;
  setMinimumTrackImage(
    image: UIImage | null,
    options: { forState: readonly UIControlStateName[] },
  ): void;
  setMaximumTrackImage(
    image: UIImage | null,
    options: { forState: readonly UIControlStateName[] },
  ): void;
  /**
   * A state that was never set falls back to the `normal` image; `null` when `normal` was not set
   * either.
   */
  thumbImageForState(state: UIControlStateName): UIImage | null;
  minimumTrackImageForState(state: UIControlStateName): UIImage | null;
  maximumTrackImageForState(state: UIControlStateName): UIImage | null;
  readonly currentThumbImage: UIImage | null;
  readonly currentMinimumTrackImage: UIImage | null;
  readonly currentMaximumTrackImage: UIImage | null;

  /**
   * Where each part is drawn, in the slider's own coordinate space. Usually pass `slider.bounds`
   * as `bounds`.
   *
   * Useful for lining something up with the thumb, such as a value bubble that follows it while
   * dragging.
   */
  trackRectForBounds(bounds: CGRectLike): CGRect;
  minimumValueImageRectForBounds(bounds: CGRectLike): CGRect;
  maximumValueImageRectForBounds(bounds: CGRectLike): CGRect;
  /**
   * Pass the result of `trackRectForBounds` as `trackRect`; `value` is the value you are asking
   * about.
   */
  thumbRectForBounds(
    bounds: CGRectLike,
    options: { trackRect: CGRectLike; value: number },
  ): CGRect;
}

/**
 * A stepper: a minus and a plus; each tap goes down or up one step.
 *
 * ```js
 * const stepper = new UIStepper();
 * stepper.maximumValue = 10;
 * stepper.addEventListener('change', () => console.log(stepper.value));
 * ```
 */
declare class UIStepper extends UIControl {
  constructor();

  /** Defaults to 0. Values outside the range are clamped to the ends. */
  value: number;
  /** Defaults to 0. */
  minimumValue: number;
  /** Defaults to 100. */
  maximumValue: number;
  /**
   * How much each tap adds or subtracts. Defaults to 1. Must be greater than 0, otherwise it
   * throws.
   */
  stepValue: number;
  /**
   * `true` (the default): while holding to repeat, dispatches `change` on every step; `false`:
   * dispatches only on release.
   */
  isContinuous: boolean;
  /** Keeps stepping while held down. Defaults to `true`. */
  autorepeat: boolean;
  /** Going past the maximum wraps to the minimum, and vice versa. Defaults to `false`. */
  wraps: boolean;
}

/**
 * A segmented control: several segments in a row, one selected at a time.
 *
 * ```js
 * const seg = new UISegmentedControl(['Day', 'Week', 'Month']);
 * seg.selectedSegmentIndex = 0;
 * seg.addEventListener('change', () => console.log(seg.selectedSegmentIndex));
 * ```
 *
 * Each segment is either a title or an image. Indices count from 0; an out-of-range index
 * throws.
 */
declare class UISegmentedControl extends UIControl {
  /** Each item is a title or an image, and they can be mixed. Omitted means no segments at all. */
  constructor(items?: readonly (string | UIImage)[] | null);

  readonly numberOfSegments: number;
  /** Which segment is selected. `-1` means none is selected (as when just created). */
  selectedSegmentIndex: number;
  /**
   * `true`: segments do not stay selected after a tap, so it works as a row of buttons. Defaults to
   * `false`.
   */
  isMomentary: boolean;
  /**
   * `true`: each segment's width is proportional to its content; `false` (the default): all
   * segments are equal width.
   */
  apportionsSegmentWidthsByContent: boolean;
  /** The color of the block behind the selected segment. `null` is the system default. */
  get selectedSegmentTintColor(): string | null;
  set selectedSegmentTintColor(value: ColorValue | null);

  /**
   * Inserts before segment `atIndex`. If `atIndex` exceeds the number of segments, inserts at the
   * end.
   */
  insertSegmentWithTitle(
    title: string | null,
    options: { atIndex: number; animated?: boolean },
  ): void;
  insertSegmentWithImage(
    image: UIImage | null,
    options: { atIndex: number; animated?: boolean },
  ): void;
  removeSegmentAtIndex(index: number, options?: { animated?: boolean }): void;
  removeAllSegments(): void;

  /** Setting a title on a segment removes its image. */
  setTitle(title: string | null, options: { forSegmentAtIndex: number }): void;
  titleForSegmentAtIndex(index: number): string | null;
  /** Setting an image on a segment removes its title. */
  setImage(image: UIImage | null, options: { forSegmentAtIndex: number }): void;
  imageForSegmentAtIndex(index: number): UIImage | null;
  /** The width of this segment, in points. 0 (the default) is automatic. */
  setWidth(width: number, options: { forSegmentAtIndex: number }): void;
  widthForSegmentAtIndex(index: number): number;
  /**
   * Shifts the title or image within this segment slightly, in points. `width` moves right,
   * `height` moves down. Defaults to 0, 0.
   */
  setContentOffset(offset: CGSizeLike, options: { forSegmentAtIndex: number }): void;
  contentOffsetForSegmentAtIndex(index: number): CGSize;
  /** Disables a single segment. All segments are enabled by default. */
  setEnabled(enabled: boolean, options: { forSegmentAtIndex: number }): void;
  isEnabledForSegmentAtIndex(index: number): boolean;
}

/**
 * A page control: a row of small dots showing "how many pages and which one is current".
 *
 * ```js
 * const pages = new UIPageControl();
 * pages.numberOfPages = 5;
 * pages.addEventListener('change', () => console.log(pages.currentPage));
 * ```
 *
 * It only displays and handles taps; it does not turn pages for you: after receiving `change`,
 * scroll the content yourself.
 */
declare class UIPageControl extends UIControl {
  constructor();

  /** Defaults to 0. Negative numbers throw. */
  numberOfPages: number;
  /**
   * The current page, counting from 0. Out-of-range values are clamped between 0 and the last page.
   */
  currentPage: number;
  /** Hides itself when there is only one page. Defaults to `false`. */
  hidesForSinglePage: boolean;
  /**
   * Whether pages can be turned by pressing and dragging along the row of dots. Defaults to `true`.
   */
  allowsContinuousInteraction: boolean;
  backgroundStyle: UIPageControlBackgroundStyle;
  direction: UIPageControlDirection;
  readonly interactionState: UIPageControlInteractionState;

  /** The color of the dots that are not the current page. `null` is the system default. */
  get pageIndicatorTintColor(): string | null;
  set pageIndicatorTintColor(value: ColorValue | null);
  /** The color of the current page's dot. */
  get currentPageIndicatorTintColor(): string | null;
  set currentPageIndicatorTintColor(value: ColorValue | null);

  /** Replaces all dots with this image. Defaults to `null` (round dots). */
  preferredIndicatorImage: UIImage | null;
  /**
   * The image for the current page's dot. When `null`, it uses the same image as the other dots.
   */
  preferredCurrentPageIndicatorImage: UIImage | null;
  /**
   * Replaces the image for one page. `null` goes back to the default. An out-of-range page throws.
   */
  setIndicatorImage(image: UIImage | null, options: { forPage: number }): void;
  /** `null` for pages that were never set individually. */
  indicatorImageForPage(page: number): UIImage | null;
  setCurrentPageIndicatorImage(image: UIImage | null, options: { forPage: number }): void;
  currentPageIndicatorImageForPage(page: number): UIImage | null;

  /** The minimum size needed to fit this many pages, in points. Negative numbers throw. */
  sizeForNumberOfPages(pageCount: number): CGSize;
}

/**
 * A date picker. Dates are `Date` objects on the JS side.
 *
 * ```js
 * const picker = new UIDatePicker();
 * picker.datePickerMode = 'date';
 * picker.addEventListener('change', () => console.log(picker.date));
 * ```
 */
declare class UIDatePicker extends UIControl {
  constructor();

  /**
   * The selected date and time. Defaults to the moment of creation. Each read gives a new `Date`
   * object.
   *
   * Only accepts `Date`; strings and timestamps are not converted, and an invalid `Date` throws.
   * Values outside `minimumDate` to `maximumDate` are clamped to the ends.
   */
  date: Date;
  /** The only difference from writing `date` is that it can animate. */
  setDate(date: Date, options?: { animated?: boolean }): void;
  /** The earliest moment that can be picked. Defaults to `null` (no limit). */
  minimumDate: Date | null;
  /** The latest moment that can be picked. Defaults to `null` (no limit). */
  maximumDate: Date | null;

  /** Defaults to `'dateAndTime'`. */
  datePickerMode: UIDatePickerMode;
  /** The preferred style. Defaults to `'automatic'`. */
  preferredDatePickerStyle: UIDatePickerStyle;
  /** The style actually in use; never `'automatic'`. */
  readonly datePickerStyle: Exclude<UIDatePickerStyle, 'automatic'>;

  /**
   * The duration selected in countdown mode, in **seconds**. Can only be written when
   * `datePickerMode` is `'countDownTimer'`; range 0 to 86399; any remainder under a minute is
   * dropped.
   */
  countDownDuration: number;
  /**
   * The step between options in the minutes column. Defaults to 1. Must divide 60 evenly and be
   * between 1 and 30.
   */
  minuteInterval: number;
  /** Whether the date is always rounded to `minuteInterval`. Defaults to `true`. */
  roundsToMinuteInterval: boolean;
}
