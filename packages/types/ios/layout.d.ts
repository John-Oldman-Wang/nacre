// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Auto Layout: anchors, constraints, UILayoutGuide.

/**
 * "A particular edge of a particular view" as an object. Cannot be constructed; get it from a
 * UIView or a UILayoutGuide.
 *
 * There are three kinds, which **cannot be connected to each other**: horizontal, vertical and
 * size. Connecting the wrong kinds throws TypeError: TypeScript already catches this, and the
 * runtime checks again.
 */
declare class NSLayoutAnchor<T extends NSLayoutAnchor<T>> extends NSObject {
  protected constructor();
  constraintEqualToAnchor(other: T, options?: { constant?: number }): NSLayoutConstraint;
  constraintGreaterThanOrEqualToAnchor(
    other: T,
    options?: { constant?: number },
  ): NSLayoutConstraint;
  constraintLessThanOrEqualToAnchor(
    other: T,
    options?: { constant?: number },
  ): NSLayoutConstraint;
}

/** Horizontal: leading / trailing / left / right / centerX. */
declare class NSLayoutXAxisAnchor extends NSLayoutAnchor<NSLayoutXAxisAnchor> {
  private constructor();
  /**
   * The system's standard spacing. How much is decided by the system from context (starting at
   * 8pt, and different near screen edges and between different controls). multiplier defaults
   * to 1 when omitted.
   */
  constraintEqualToSystemSpacingAfterAnchor(
    other: NSLayoutXAxisAnchor,
    options?: { multiplier?: number },
  ): NSLayoutConstraint;
  constraintGreaterThanOrEqualToSystemSpacingAfterAnchor(
    other: NSLayoutXAxisAnchor,
    options?: { multiplier?: number },
  ): NSLayoutConstraint;
  constraintLessThanOrEqualToSystemSpacingAfterAnchor(
    other: NSLayoutXAxisAnchor,
    options?: { multiplier?: number },
  ): NSLayoutConstraint;
  /** The distance between two anchors, which is itself a quantity that can be constrained. */
  anchorWithOffsetToAnchor(other: NSLayoutXAxisAnchor): NSLayoutDimension;
}

/** Vertical: top / bottom / centerY / firstBaseline / lastBaseline. */
declare class NSLayoutYAxisAnchor extends NSLayoutAnchor<NSLayoutYAxisAnchor> {
  private constructor();
  constraintEqualToSystemSpacingBelowAnchor(
    other: NSLayoutYAxisAnchor,
    options?: { multiplier?: number },
  ): NSLayoutConstraint;
  constraintGreaterThanOrEqualToSystemSpacingBelowAnchor(
    other: NSLayoutYAxisAnchor,
    options?: { multiplier?: number },
  ): NSLayoutConstraint;
  constraintLessThanOrEqualToSystemSpacingBelowAnchor(
    other: NSLayoutYAxisAnchor,
    options?: { multiplier?: number },
  ): NSLayoutConstraint;
  anchorWithOffsetToAnchor(other: NSLayoutYAxisAnchor): NSLayoutDimension;
}

/**
 * Size: width / height. Only it can be compared with a constant, and only it can take a multiplier.
 */
declare class NSLayoutDimension extends NSLayoutAnchor<NSLayoutDimension> {
  private constructor();
  constraintEqualToConstant(value: number): NSLayoutConstraint;
  constraintGreaterThanOrEqualToConstant(value: number): NSLayoutConstraint;
  constraintLessThanOrEqualToConstant(value: number): NSLayoutConstraint;
  constraintEqualToAnchor(
    other: NSLayoutDimension,
    options?: { multiplier?: number; constant?: number },
  ): NSLayoutConstraint;
  constraintGreaterThanOrEqualToAnchor(
    other: NSLayoutDimension,
    options?: { multiplier?: number; constant?: number },
  ): NSLayoutConstraint;
  constraintLessThanOrEqualToAnchor(
    other: NSLayoutDimension,
    options?: { multiplier?: number; constant?: number },
  ): NSLayoutConstraint;
}

/**
 * A constraint: item1.attr1 <relation> multiplier × item2.attr2 + constant.
 * Created from anchors; after creation only constant, priority, isActive and identifier can
 * change.
 */
declare class NSLayoutConstraint extends NSObject {
  private constructor();
  /**
   * When activated, it is installed on the nearest common ancestor of both ends. Throws if there is
   * no common ancestor.
   */
  isActive: boolean;
  /** The only writable number in a constraint; this is what animations change. */
  constant: number;
  /** Writes accept a name or a number; reads always return a number. */
  get priority(): number;
  set priority(value: UILayoutPriorityLike);
  /** For debugging. UIKit prints it when reporting conflicting constraints. */
  identifier: string | null;

  readonly multiplier: number;
  readonly relation: NSLayoutRelation;
  readonly firstAttribute: NSLayoutAttribute;
  readonly secondAttribute: NSLayoutAttribute;
  /**
   * firstItem / secondItem are not exposed: natively they are assign, so they become dangling
   * pointers as soon as the view dies, and the header itself advises against using them. To get
   * the views at both ends, go through the anchors.
   */
  readonly firstAnchor: NSLayoutXAxisAnchor | NSLayoutYAxisAnchor | NSLayoutDimension;
  readonly secondAnchor:
    | NSLayoutXAxisAnchor
    | NSLayoutYAxisAnchor
    | NSLayoutDimension
    | null;

  /**
   * Batch activation beats setting isActive = true one by one: no momentarily unsatisfiable
   * intermediate state.
   */
  static activateConstraints(constraints: readonly NSLayoutConstraint[]): void;
  static deactivateConstraints(constraints: readonly NSLayoutConstraint[]): void;
}

/**
 * A one-dimensional arrangement container: translates "lay these out in a row / column" into
 * constraints.
 *
 * It draws nothing itself, so `backgroundColor` and the like show nothing when set; for a
 * background color, wrap it in a plain `UIView`.
 *
 * ```js
 * const row = new UIStackView([avatar, name, badge]);
 * row.axis = 'horizontal';
 * row.distribution = 'fillEqually';
 * row.spacing = 12;
 * ```
 *
 * Set `isHidden = true` on an item and it **collapses**, with the remaining items rearranged
 * automatically: something hand-written constraints cannot do (constraints can only be
 * deactivated; they do not fill the gap automatically).
 */
declare class UIStackView extends UIView {
  /** Empty when omitted; passing an array is equivalent to `initWithArrangedSubviews:`. */
  constructor(arrangedSubviews?: readonly UIView[]);

  /** Whether to lay out as a row or a column. Defaults to `'horizontal'`. */
  axis: UILayoutConstraintAxis;
  /** How space is distributed along the axis. Defaults to `'fill'`. */
  distribution: UIStackViewDistribution;
  /**
   * How items are aligned perpendicular to the axis. Defaults to `'fill'`. Writing `'top'` reads
   * back as `'leading'`.
   */
  alignment: UIStackViewAlignment;
  /** The spacing between adjacent items. Defaults to `0`; negative values make them overlap. */
  spacing: UIStackViewSpacing;
  /**
   * In a vertical arrangement, measures spacing from baselines. Defaults to `false`; no effect in a
   * horizontal arrangement.
   */
  isBaselineRelativeArrangement: boolean;
  /** Edge constraints use the layout margins instead of the bounds. Defaults to `false`. */
  isLayoutMarginsRelativeArrangement: boolean;

  /** The arrangement order, not the z-order of `subviews`. A subset of `subviews`. */
  readonly arrangedSubviews: UIView[];

  /** Adds to the end of the arrangement. If it is not a subview, it is also added to `subviews`. */
  addArrangedSubview(view: UIView): void;
  /**
   * Removes it from the arrangement, but it **remains a subview**: it just stops being laid out
   * and stays where it is. To really remove it, use `view.removeFromSuperview()`, which also
   * takes it out of the arrangement automatically.
   */
  removeArrangedSubview(view: UIView): void;
  /**
   * Inserts at the given position in the arrangement. An out-of-range `atIndex` throws TypeError.
   */
  insertArrangedSubview(view: UIView, options: { atIndex: number }): void;

  /** Sets the spacing after one particular item, taking precedence over `spacing`. */
  setCustomSpacing(
    spacing: UIStackViewCustomSpacing,
    options: { afterView: UIView },
  ): void;
  /** `'default'` if never set. */
  customSpacingAfterView(view: UIView): UIStackViewCustomSpacing;
}

/**
 * A rectangle that draws nothing. For placeholders, grouping and spacing; saves a layer compared
 * with inserting a transparent UIView.
 * It has two fewer anchors than UIView: no baselines, because it has no text.
 */
declare class UILayoutGuide extends NSObject {
  constructor();
  readonly owningView: UIView | null;
  /** Where this guide sits after solving, in owningView's coordinate space. */
  readonly layoutFrame: CGRect;
  identifier: string;

  readonly leadingAnchor: NSLayoutXAxisAnchor;
  readonly trailingAnchor: NSLayoutXAxisAnchor;
  readonly leftAnchor: NSLayoutXAxisAnchor;
  readonly rightAnchor: NSLayoutXAxisAnchor;
  readonly topAnchor: NSLayoutYAxisAnchor;
  readonly bottomAnchor: NSLayoutYAxisAnchor;
  readonly widthAnchor: NSLayoutDimension;
  readonly heightAnchor: NSLayoutDimension;
  readonly centerXAnchor: NSLayoutXAxisAnchor;
  readonly centerYAnchor: NSLayoutYAxisAnchor;
}
