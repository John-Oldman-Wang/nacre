// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Where things pop up from: UIPopoverPresentationController (configuration of popover-style
// presentation) and its base class UIPresentationController, plus popoverPresentationController
// on UIViewController.

/**
 * Which directions the popover's arrow may point.
 *
 * - `up`: arrow points up, popover below the source
 * - `down`: arrow points down, popover above the source
 * - `left`: arrow points left, popover to the right of the source
 * - `right`: arrow points right, popover to the left of the source
 */
type UIPopoverArrowDirection = 'up' | 'down' | 'left' | 'right';

/**
 * Who places a presented page, and how. Created by the system; **there is no constructor**.
 *
 * It has no members of its own for now; what is used is the subclass
 * `UIPopoverPresentationController`.
 */
declare class UIPresentationController extends NSObject {
  protected constructor();
}

/**
 * Configuration of popover-style presentation: where the page pops up from, which way the arrow
 * points, and which views outside stay tappable while it is shown.
 *
 * Created by the system; **there is no constructor**. Get it from the page's
 * `popoverPresentationController`. On iPhone, action sheets (`UIAlertController` with
 * `actionSheet`) and the share sheet (`UIActivityViewController`) each have one; with a source
 * they pop up from the source, and without one they appear in the middle of the screen.
 *
 * ```js
 * const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
 * sheet.addAction(UIAlertAction.actionWithTitle('Delete', { style: 'destructive' }));
 * const popover = sheet.popoverPresentationController;
 * if (popover) popover.sourceView = moreButton;
 * vc.presentViewController(sheet, { animated: true });
 * ```
 */
declare class UIPopoverPresentationController extends UIPresentationController {
  private constructor();

  /** Pops up from this view. Defaults to `null`. */
  sourceView: UIView | null;
  /**
   * Which part of `sourceView`, in `sourceView`'s coordinates, in pt. Defaults to `null`: the
   * whole `sourceView`, following its size.
   */
  get sourceRect(): CGRect | null;
  set sourceRect(value: CGRectLike | null);
  /**
   * Pops up from this item: a navigation bar button, a tab bar item, a view or a layout guide.
   * Defaults to `null`. Navigation bar buttons can only use this; `sourceView` cannot take them.
   */
  sourceItem: UIBarButtonItem | UITabBarItem | UIView | UILayoutGuide | null;
  /**
   * Which directions the arrow may point. Defaults to all four. An empty array means no arrow,
   * with the popover covering the source. Reads back in the order `up`, `down`, `left`, `right`.
   */
  get permittedArrowDirections(): UIPopoverArrowDirection[];
  set permittedArrowDirections(value: readonly UIPopoverArrowDirection[]);
  /**
   * Whether the popover may cover the source when the content does not fit. Defaults to `false` for
   * action sheets and `true` for the share sheet.
   */
  canOverlapSourceViewRect: boolean;
  /**
   * Views outside the popover that stay tappable while it is shown. Defaults to an empty array:
   * tapping anywhere outside the popover dismisses it. Writing `null` is the same as writing an
   * empty array.
   */
  get passthroughViews(): UIView[];
  set passthroughViews(value: readonly UIView[] | null);
  /** The popover's background color. Defaults to `null`: the system background color. */
  get backgroundColor(): string | null;
  set backgroundColor(value: ColorValue | null);
  /** The minimum distance between the popover and the screen edges, in pt. */
  get popoverLayoutMargins(): UIEdgeInsets;
  set popoverLayoutMargins(value: UIEdgeInsetsLike);
}

interface UIViewController {
  /**
   * The configuration for presenting this page as a popover. Only present when the page's
   * `modalPresentationStyle` is `'popover'`; `null` for other styles. Action sheets and the share
   * sheet have one as soon as they are created; alerts have `null`.
   */
  readonly popoverPresentationController: UIPopoverPresentationController | null;
}
