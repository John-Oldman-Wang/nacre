// Layout: how a child sits in its parent (`view.layout`: size, margins, weight, gravity,
// constraints); the results of layout (`frame`, `locationInWindow`, `locationOnScreen`,
// `measure()`) and the `layoutchange` event; the states of LinearLayout, FrameLayout and
// ConstraintLayout themselves, and ViewGroup's clipping.
//
// "How a child is placed in its parent" is written on the child (`view.layout`) and read by the
// parent. Fields the parent does not read (a FrameLayout does not read `weight`) are kept, and
// take effect once the view moves under a parent that reads them.
//
// All lengths are dp. Layout values are `null` while the view is free and before its first layout.
// A misspelled name logs one warning and leaves the value unchanged; a value of the wrong type
// throws a `TypeError`, and one out of range a `RangeError`.

// ---- Enums ----

/**
 * A size named instead of given in dp: `'wrapContent'` is as big as the content, `'matchParent'`
 * as big as the parent, `'matchConstraint'` whatever the constraints leave (only in a
 * `ConstraintLayout`; under other parents it counts as `null`).
 */
type LayoutSize = 'wrapContent' | 'matchParent' | 'matchConstraint';

/** `LinearLayout.showDividers`: where dividers are drawn. */
type ShowDividers = 'beginning' | 'middle' | 'end';

/**
 * How a chain of constrained views shares the space: `'spread'` spreads them out evenly,
 * `'spreadInside'` the same but with the ends at the edges, `'packed'` packs them together.
 */
type ChainStyle = 'spread' | 'spreadInside' | 'packed';

/**
 * Whether a view counts when its `ConstraintLayout` works out its own `'wrapContent'` size:
 * `'included'` in both directions, `'horizontalOnly'` / `'verticalOnly'` in one, `'skipped'` in
 * neither.
 */
type WrapBehavior = 'included' | 'horizontalOnly' | 'verticalOnly' | 'skipped';

/** Gravity names for the horizontal direction. `'start'` and `'end'` follow the layout direction. */
type GravityHorizontal = 'left' | 'right' | 'centerHorizontal' | 'fillHorizontal' | 'start' | 'end';

/** Gravity names for the vertical direction. */
type GravityVertical = 'top' | 'bottom' | 'centerVertical' | 'fillVertical';

/** The two gravity switches that clip the content to the container's edges. */
type GravityClip = 'clipHorizontal' | 'clipVertical';

/**
 * A gravity name as layout takes it: horizontally only `'start'` / `'end'` (which follow the layout
 * direction), not `'left'` / `'right'`. An array gives at most one name per direction, plus the
 * clipping switches; more than one per direction logs a warning and leaves the value unchanged.
 */
type LayoutGravity = Exclude<GravityHorizontal, 'left' | 'right'> | GravityVertical | GravityClip;

// ---- view.layout ----

/** Margins as read back from `view.layout.margin`, in dp. Frozen. */
interface LayoutMargin {
  readonly top: number;
  readonly bottom: number;
  readonly start: number;
  readonly end: number;
}

/** Margins as written: the sides not given are `0`. In dp; may be negative. */
interface LayoutMarginInit {
  top?: number;
  bottom?: number;
  start?: number;
  end?: number;
}

/**
 * A constraint's target: `'parent'` or a view (lined up with the same edge of it), or
 * `{ to, edge }` (lined up with another of its edges; `edge` omitted is the same edge). A target
 * that is not in the same `ConstraintLayout` has no effect.
 */
type ConstraintTarget<Edge extends string> = 'parent' | View | { to: 'parent' | View; edge?: Edge };

/** A constraint's target as read back: `{ to, edge }` always has its `edge`, and is frozen. */
type ConstraintTargetValue<Edge extends string> =
  | 'parent'
  | View
  | { readonly to: 'parent' | View; readonly edge: Edge };

/** Places a view on a circle around another view's center. */
interface ConstraintCircleInit {
  /** The view whose center is the circle's center. Required. */
  to: 'parent' | View;
  /** In dp. Defaults to `0`. */
  radius?: number;
  /** In degrees, clockwise from straight up. Defaults to `0`. */
  angle?: number;
}

/** `constraints.circle` as read back. Frozen. */
interface ConstraintCircle {
  readonly to: 'parent' | View;
  /** In dp. */
  readonly radius: number;
  /** In degrees, clockwise from straight up. */
  readonly angle: number;
}

/** The margin used for an edge while its target's `visibility` is `'gone'`, in dp; `null` is not set. */
interface ConstraintGoneMarginInit {
  top?: number | null;
  bottom?: number | null;
  start?: number | null;
  end?: number | null;
  baseline?: number | null;
}

/** `constraints.goneMargin` as read back. Frozen. */
interface ConstraintGoneMargin {
  readonly top: number | null;
  readonly bottom: number | null;
  readonly start: number | null;
  readonly end: number | null;
  readonly baseline: number | null;
}

/**
 * Where a view sits in a `ConstraintLayout`, as written. Every member is optional; the ones not
 * given take their defaults, and unknown keys are ignored.
 */
interface LayoutConstraintsInit {
  /** Lines up the start edge with the target's `'start'` or `'end'`. */
  start?: ConstraintTarget<'start' | 'end'> | null;
  /** Lines up the end edge with the target's `'start'` or `'end'`. */
  end?: ConstraintTarget<'start' | 'end'> | null;
  /** Lines up the top edge with the target's `'top'` or `'bottom'`. */
  top?: ConstraintTarget<'top' | 'bottom'> | null;
  /** Lines up the bottom edge with the target's `'top'` or `'bottom'`. */
  bottom?: ConstraintTarget<'top' | 'bottom'> | null;
  /** Lines up the text baseline with the target's `'baseline'`, `'top'` or `'bottom'`. */
  baseline?: ConstraintTarget<'baseline' | 'top' | 'bottom'> | null;
  /** Where the view sits between its start and end targets, 0–1. Defaults to `0.5`. */
  horizontalBias?: number;
  /** Where the view sits between its top and bottom targets, 0–1. Defaults to `0.5`. */
  verticalBias?: number;
  /** Read from the first view of a horizontal chain. Defaults to `'spread'`. */
  horizontalChainStyle?: ChainStyle;
  /** Read from the first view of a vertical chain. Defaults to `'spread'`. */
  verticalChainStyle?: ChainStyle;
  /** This view's share of a horizontal chain (with `width: 'matchConstraint'`); `null` is none. Defaults to `null`. */
  horizontalWeight?: number | null;
  /** This view's share of a vertical chain (with `height: 'matchConstraint'`); `null` is none. Defaults to `null`. */
  verticalWeight?: number | null;
  /**
   * Width to height, such as `'2:1'` or `'0.5'`; `'H,16:9'` / `'W,16:9'` says which side is worked
   * out. `null` is none. Defaults to `null`.
   */
  dimensionRatio?: string | null;
  /** Whether a `'wrapContent'` width is kept between the start and end targets. Defaults to `false`. */
  constrainedWidth?: boolean;
  /** Whether a `'wrapContent'` height is kept between the top and bottom targets. Defaults to `false`. */
  constrainedHeight?: boolean;
  /** The smallest width for `'matchConstraint'`, in dp. Defaults to `0`. */
  minWidth?: number;
  /** The smallest height for `'matchConstraint'`, in dp. Defaults to `0`. */
  minHeight?: number;
  /** The largest width for `'matchConstraint'`, in dp, greater than 0; `null` is unlimited. Defaults to `null`. */
  maxWidth?: number | null;
  /** The largest height for `'matchConstraint'`, in dp, greater than 0; `null` is unlimited. Defaults to `null`. */
  maxHeight?: number | null;
  /** A `'matchConstraint'` width as a fraction of the parent's (`0.5` is half); `null` is none. Defaults to `null`. */
  widthPercent?: number | null;
  /** A `'matchConstraint'` height as a fraction of the parent's (`0.5` is half); `null` is none. Defaults to `null`. */
  heightPercent?: number | null;
  /** Places the view on a circle around another view's center; `null` is none. Defaults to `null`. */
  circle?: ConstraintCircleInit | null;
  /** The margins used while an edge's target is `'gone'`. Defaults to all `null`. */
  goneMargin?: ConstraintGoneMarginInit | null;
  /** The margin of the baseline constraint, in dp. Defaults to `0`. */
  baselineMargin?: number;
  /** Whether the view counts when the parent works out its own `'wrapContent'` size. Defaults to `'included'`. */
  wrapBehaviorInParent?: WrapBehavior;
}

/** `view.layout.constraints` as read back: every member filled in, frozen. */
interface LayoutConstraints {
  readonly start: ConstraintTargetValue<'start' | 'end'> | null;
  readonly end: ConstraintTargetValue<'start' | 'end'> | null;
  readonly top: ConstraintTargetValue<'top' | 'bottom'> | null;
  readonly bottom: ConstraintTargetValue<'top' | 'bottom'> | null;
  readonly baseline: ConstraintTargetValue<'baseline' | 'top' | 'bottom'> | null;
  readonly horizontalBias: number;
  readonly verticalBias: number;
  readonly horizontalChainStyle: ChainStyle;
  readonly verticalChainStyle: ChainStyle;
  readonly horizontalWeight: number | null;
  readonly verticalWeight: number | null;
  readonly dimensionRatio: string | null;
  readonly constrainedWidth: boolean;
  readonly constrainedHeight: boolean;
  readonly minWidth: number;
  readonly minHeight: number;
  readonly maxWidth: number | null;
  readonly maxHeight: number | null;
  readonly widthPercent: number | null;
  readonly heightPercent: number | null;
  readonly circle: ConstraintCircle | null;
  readonly goneMargin: ConstraintGoneMargin;
  readonly baselineMargin: number;
  readonly wrapBehaviorInParent: WrapBehavior;
}

/**
 * How a view sits in its parent, written as a whole (`view.layout = { … }`). The members not given
 * go back to their defaults. A misspelled name in any member logs a warning and nothing is written.
 */
interface ViewLayoutInit {
  /** In dp (not negative), or a named size; `null` is the parent's default. Defaults to `null`. */
  width?: number | LayoutSize | null;
  /** In dp (not negative), or a named size; `null` is the parent's default. Defaults to `null`. */
  height?: number | LayoutSize | null;
  /** A number is the same on all four sides. Defaults to `0` on every side. */
  margin?: number | LayoutMarginInit | null;
  /** The share of a `LinearLayout`'s leftover space. Not negative. Defaults to `0`. */
  weight?: number;
  /** Where the view sits in a `LinearLayout` or `FrameLayout`; `null` is not given. Defaults to `null`. */
  gravity?: readonly LayoutGravity[] | null;
  /** Where the view sits in a `ConstraintLayout`; `null` is no constraints. */
  constraints?: LayoutConstraintsInit | null;
}

/**
 * The live object `view.layout` returns: one per view, reading and writing that view's layout one
 * member at a time, like `el.style` on the Web. Writing a member while the view is attached lays it
 * out again.
 *
 * ```js
 * label.layout.width = 'matchParent';
 * label.layout.margin = { top: 8 };
 * ```
 */
interface ViewLayout {
  /** In dp (not negative), or a named size; `null` is the parent's default. */
  width: number | LayoutSize | null;
  /** In dp (not negative), or a named size; `null` is the parent's default. */
  height: number | LayoutSize | null;
  /** Read back frozen with all four sides; write the whole thing back to change it. */
  get margin(): LayoutMargin;
  set margin(value: number | LayoutMarginInit | null);
  /** The share of a `LinearLayout`'s leftover space. */
  weight: number;
  /** Read back frozen, as written (not reordered). `[]` is no gravity, `null` is not given. */
  gravity: readonly LayoutGravity[] | null;
  /** Read back frozen with every member filled in; written as a whole. */
  get constraints(): LayoutConstraints;
  set constraints(value: LayoutConstraintsInit | null);
}

// ---- Added to View ----

interface ViewEventMap {
  /**
   * The view's position or size changed (dispatched in the next turn, not cancelable). Read
   * `frame` for the new values.
   */
  'layoutchange': Event;
}

interface View {
  /**
   * How the view sits in its parent. Reading gives the same live object every time; writing a
   * whole `{ … }` (or another view's `layout`) replaces it, `null` sets everything back to the
   * defaults. Not read for an activity's `contentView`, which fills the activity.
   */
  get layout(): ViewLayout;
  set layout(value: ViewLayoutInit | null);
  /**
   * Position relative to the parent and size, in dp. Frozen. `null` while free and before the first
   * layout.
   */
  readonly frame: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  } | null;
  /** The top left corner's position in the window, in dp. Frozen. `null` while free and before the first layout. */
  readonly locationInWindow: { readonly x: number; readonly y: number } | null;
  /** The top left corner's position on the screen, in dp. Frozen. `null` while free and before the first layout. */
  readonly locationOnScreen: { readonly x: number; readonly y: number } | null;
  /**
   * Measures the view once under the given conditions, without changing where it is laid out.
   * Returns the measured size in dp, frozen; `null` while free. The options are checked even while
   * free: both `width` and `maxWidth` (or `height` and `maxHeight`) throw a `TypeError`, a
   * negative length a `RangeError`.
   */
  measure(options?: MeasureOptions | null): { readonly width: number; readonly height: number } | null;
  /** The smallest width it measures to (with `'wrapContent'`, for example), in dp. Defaults to `0`. */
  minimumWidth: number;
  /** The smallest height it measures to, in dp. Defaults to `0`. */
  minimumHeight: number;
}

/**
 * `view.measure()`'s conditions, per direction: an exact size, a maximum, or neither (unlimited).
 * Give at most one of the two per direction. In dp.
 */
interface MeasureOptions {
  /** Exactly this wide. */
  width?: number | null;
  /** At most this wide. */
  maxWidth?: number | null;
  /** Exactly this tall. */
  height?: number | null;
  /** At most this tall. */
  maxHeight?: number | null;
}

// ---- Added to ViewGroup and LinearLayout ----

interface ViewGroup {
  /** Whether children are clipped to this view's bounds. Defaults to `true`. */
  clipChildren: boolean;
  /** Whether children are clipped to this view's padding. Defaults to `true`. */
  clipToPadding: boolean;
}

interface LinearLayout {
  /**
   * Where the children sit as a group. Read back frozen, as written. Defaults to
   * `['start', 'top']`.
   */
  gravity: readonly LayoutGravity[];
  /** The total of the weights; `null` adds up the children's weights. Greater than 0. Defaults to `null`. */
  weightSum: number | null;
  /** Whether children in a row line up their text baselines. Defaults to `true`. */
  isBaselineAligned: boolean;
  /** Whether every weighted child is measured as big as the biggest one. Defaults to `false`. */
  isMeasureWithLargestChildEnabled: boolean;
  /** Where dividers are drawn. Read back frozen, as written. Defaults to `[]`. */
  showDividers: readonly ShowDividers[];
  /** The padding at both ends of each divider, in dp. Defaults to `0`. */
  dividerPadding: number;
}

// ---- FrameLayout, ConstraintLayout ----

/** Stacks its children on top of each other; each child's `layout.gravity` places it. */
declare class FrameLayout extends ViewGroup {
  constructor();
  /** Whether children are measured even when they are `'gone'`. Defaults to `false`. */
  measureAllChildren: boolean;
}

/**
 * Places each child by its `layout.constraints`: lined up with the parent or with other children.
 *
 * ```js
 * const box = new ConstraintLayout();
 * const title = new TextView();
 * title.layout = { constraints: { start: 'parent', top: 'parent' } };
 * box.addView(title);
 * ```
 */
declare class ConstraintLayout extends ViewGroup {
  constructor();
  /** The smallest width when it is itself `'wrapContent'`, in dp. Defaults to `0`. */
  minWidth: number;
  /** The smallest height when it is itself `'wrapContent'`, in dp. Defaults to `0`. */
  minHeight: number;
  /** The largest width when it is itself `'wrapContent'`, in dp; `null` is unlimited. Defaults to `null`. */
  maxWidth: number | null;
  /** The largest height when it is itself `'wrapContent'`, in dp; `null` is unlimited. Defaults to `null`. */
  maxHeight: number | null;
}
