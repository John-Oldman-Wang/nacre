// Trait collections: whether the current environment is dark or light, the screen's scale, how
// large text is.

/**
 * A set of values describing "what the current environment is like". Read from the
 * `traitCollection` of a view, page or scene; all read-only, and you cannot create one yourself.
 *
 * ```js
 * if (view.traitCollection.userInterfaceStyle === 'dark') {
 *   // dark mode right now
 * }
 * ```
 *
 * Each read of `traitCollection` gives the values at that moment; they do not update by
 * themselves. To be notified of changes, listen for the `traitchange` event.
 */
declare class UITraitCollection extends NSObject {
  private constructor();
  /** Dark or light. */
  readonly userInterfaceStyle: UIUserInterfaceStyle;
  /** How many pixels 1 pt is on screen. 3 on current iPhones. */
  readonly displayScale: number;
  /** The text size the user chose in system Settings. */
  readonly preferredContentSizeCategory: UIContentSizeCategory;
  /** Whether there is ample room horizontally. */
  readonly horizontalSizeClass: UIUserInterfaceSizeClass;
  /** Whether there is ample room vertically. */
  readonly verticalSizeClass: UIUserInterfaceSizeClass;
  /** Whether the user turned on "Increase Contrast". */
  readonly accessibilityContrast: UIAccessibilityContrast;
  /** Whether text runs left to right or right to left. */
  readonly layoutDirection: UITraitEnvironmentLayoutDirection;
}

/** The `traitchange` event. */
declare class UITraitChangeEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UITraitChangeEvent, 'previousTraitCollection'>>);
  /**
   * The set of values before the change. Read the current values from
   * `event.target.traitCollection`.
   */
  readonly previousTraitCollection: UITraitCollection;
}
