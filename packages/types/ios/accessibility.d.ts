// Accessibility: the set of properties the screen reader (VoiceOver) needs, on UIView.

/**
 * What kind of thing this element is to the screen reader. `accessibilityTraits` is an array of
 * these names and can hold several at once (`['button', 'selected']`).
 */
type UIAccessibilityTraits =
  | 'button' | 'link' | 'header' | 'searchField' | 'image' | 'selected' | 'playsSound'
  | 'keyboardKey' | 'staticText' | 'summaryElement' | 'notEnabled' | 'updatesFrequently'
  | 'startsMediaSession' | 'adjustable' | 'allowsDirectInteraction' | 'causesPageTurn'
  | 'tabBar' | 'toggleButton' | 'supportsZoom';

interface UIView {
  /**
   * Whether the screen reader stops on this view and reads it as one unit. `UIView` defaults to
   * `false` (the screen reader reads its subviews instead); `UILabel`, `UIButton` and the like
   * default to `true`.
   */
  isAccessibilityElement: boolean;
  /**
   * The name the screen reader reads: what it is. For `UILabel` and `UIButton`, the displayed text
   * when not set.
   */
  accessibilityLabel: string | null;
  /** A hint read after the name: what operating it does. Users can turn hints off in Settings. */
  accessibilityHint: string | null;
  /** The current value, such as a slider's "50%". Values that change go here, not in the name. */
  accessibilityValue: string | null;
  /** An identifier for UI automation tests to find the element. Not read by the screen reader. */
  accessibilityIdentifier: string | null;
  /**
   * What kind of thing it is: a button, a header, selected… The screen reader decides how to read
   * and operate it from this. An unknown name logs a warning and the whole assignment has no
   * effect; a value that is not an array throws `TypeError`.
   */
  accessibilityTraits: UIAccessibilityTraits[];
  /** Hides all subviews from the screen reader. Defaults to `false`. */
  accessibilityElementsHidden: boolean;
  /**
   * The screen reader stays inside this view and skips its sibling views. For overlays. Defaults to
   * `false`.
   */
  accessibilityViewIsModal: boolean;
  /** Subviews are read grouped under this view, one group at a time. Defaults to `false`. */
  shouldGroupAccessibilityChildren: boolean;
}
