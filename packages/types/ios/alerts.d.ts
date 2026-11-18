// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// System alerts and the share sheet: UIAlertController (alerts and action sheets), UIAlertAction
// (a button on an alert) and UIActivityViewController (the system share sheet).
// Both controllers are pages; present them with `presentViewController()`.

/**
 * The style of a button on an alert.
 *
 * - `default`: a normal button
 * - `cancel`: cancel. At most one per alert; the system puts it in a fixed position, and in an
 *   action sheet, tapping the empty area outside the menu is the same as tapping it
 * - `destructive`: an action that deletes something and cannot be undone; its title is red
 */
type UIAlertActionStyle = 'default' | 'cancel' | 'destructive';

/**
 * The style of an alert.
 *
 * - `alert`: an alert in the middle of the screen; can have text fields
 * - `actionSheet`: a menu that rises from the bottom of the screen; cannot have text fields
 */
type UIAlertControllerStyle = 'actionSheet' | 'alert';

/**
 * How severe an alert is. `critical` means the user must deal with it right away; the system may
 * show it in a more prominent style.
 */
type UIAlertControllerSeverity = 'default' | 'critical';

/** The event names of an alert button. There is only one: the user tapped this button. */
type UIAlertActionEventType = 'click';

/**
 * A button on an alert.
 *
 * **There is no constructor**; create one with `UIAlertAction.actionWithTitle()`. The title and
 * style cannot change after creation. When the user taps it, the alert is dismissed first and
 * then this button dispatches `click`.
 *
 * ```js
 * const remove = UIAlertAction.actionWithTitle('Delete', { style: 'destructive' });
 * remove.addEventListener('click', () => deletePhoto());
 * alert.addAction(remove);
 * ```
 */
declare class UIAlertAction extends NSObject {
  private constructor();
  /**
   * Creates a button. `title` is required (an empty string is fine); `style` is required and an
   * unknown value throws `TypeError`.
   */
  static actionWithTitle(title: string, options: { style: UIAlertActionStyle }): UIAlertAction;
  addEventListener(
    type: UIAlertActionEventType,
    callback: EventListener | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener(type: UIAlertActionEventType, callback: EventListener | null): void;

  /** The text on the button. */
  readonly title: string;
  readonly style: UIAlertActionStyle;
  /** Defaults to `true`. When `false`, the button is grayed out and cannot be tapped. */
  isEnabled: boolean;
}

/**
 * A system alert: an alert in the middle of the screen (`alert`), or a menu that rises from the
 * bottom (`actionSheet`).
 *
 * It is a page with **no constructor**: create it with
 * `UIAlertController.alertControllerWithTitle()` and present it with `presentViewController()`.
 * Read and write the title through the inherited `title`.
 *
 * ```js
 * const alert = UIAlertController.alertControllerWithTitle('Delete this photo?', {
 *   message: 'This can\'t be undone.',
 *   preferredStyle: 'alert',
 * });
 * alert.addAction(UIAlertAction.actionWithTitle('Cancel', { style: 'cancel' }));
 * vc.presentViewController(alert, { animated: true });
 * ```
 */
declare class UIAlertController extends UIViewController {
  private constructor();
  /**
   * Creates an alert. `title` and `message` can both be `null`; `preferredStyle` is required
   * and cannot change after creation.
   */
  static alertControllerWithTitle(
    title: string | null,
    options: { message?: string | null; preferredStyle: UIAlertControllerStyle },
  ): UIAlertController;

  /**
   * An alert **has no events of its own**. The page's `beforedismiss` / `dismiss` /
   * `dismissattempt` are not available on an alert, and listening for them throws `TypeError`;
   * to know which button the user tapped, listen for `click` on that button (`UIAlertAction`).
   * Only the inherited `traitchange` can be listened for.
   */
  addEventListener(
    type: 'traitchange',
    callback: EventListener | null,
    options?: AddEventListenerOptions,
  ): void;

  /** Explanatory text below the title. */
  message: string | null;
  readonly preferredStyle: UIAlertControllerStyle;
  /** Defaults to `'default'`. */
  severity: UIAlertControllerSeverity;

  /**
   * Adds a button. Buttons appear on the alert in the order they were added (the system places
   * the cancel-style one).
   *
   * Throws `TypeError` when the argument is not a `UIAlertAction`, or when a cancel-style button
   * already exists and another one is added.
   */
  addAction(action: UIAlertAction): void;
  /** All buttons added so far. */
  readonly actions: UIAlertAction[];
  /**
   * The button shown in bold on an alert; pressing Return on an attached keyboard also triggers
   * it. Defaults to `null`. It must be a button already added with `addAction()`, otherwise it
   * throws `TypeError`.
   */
  preferredAction: UIAlertAction | null;

  /**
   * Adds a text field and returns it. Configure it as usual (`placeholder`,
   * `isSecureTextEntry`, keyboard type…), and read the result from its `text` after the user taps
   * a button.
   *
   * Only the `alert` style can have text fields; calling this on an `actionSheet` throws
   * `TypeError`.
   */
  addTextField(): UITextField;
  /** All text fields added so far; an empty array when there are none. */
  readonly textFields: UITextField[];
}

/**
 * The system's built-in share actions.
 *
 * Share extensions of third-party apps are not in this list. When one of them appears in the
 * `activityType` of the `complete` event, it is the extension's own identifier (a dotted
 * string).
 */
type UIActivityType =
  | 'postToFacebook' | 'postToTwitter' | 'postToWeibo' | 'message' | 'mail' | 'print'
  | 'copyToPasteboard' | 'assignToContact' | 'saveToCameraRoll' | 'addToReadingList'
  | 'postToFlickr' | 'postToVimeo' | 'postToTencentWeibo' | 'airDrop' | 'openInIBooks'
  | 'markupAsPDF' | 'sharePlay' | 'collaborationInviteWithLink' | 'collaborationCopyLink'
  | 'addToHomeScreen';

/**
 * Sections of the share sheet that can be hidden as a whole. `peopleSuggestions` is the row of
 * suggested contacts at the top.
 */
type UIActivitySectionTypes = 'peopleSuggestions';

/** The share sheet's own event names. There is only one: the sheet finished. */
type UIActivityViewControllerEventType = 'complete';

/**
 * The data the `complete` event carries.
 *
 * The callback parameter's type is not narrowed (the `EventTarget` base class signature does not
 * allow it); cast it to read it:
 *
 * ```js
 * sheet.addEventListener('complete', (e) => {
 *   const { completed } = /** @type {UIActivityViewControllerCompletionEvent} *\/ (e);
 * });
 * ```
 */
declare interface UIActivityViewControllerCompletionEvent extends Event {
  /**
   * Which action the user chose. A built-in action is one of the names in `UIActivityType`; a
   * third-party extension is its own identifier; `null` when the sheet was closed without
   * choosing any action.
   */
  readonly activityType: UIActivityType | (string & {}) | null;
  /**
   * `true`: the chosen action completed. `false`: it did not, including when the user just closed
   * the sheet.
   */
  readonly completed: boolean;
  /** The error when the action failed, with `code` and `domain`; `null` if there is none. */
  readonly activityError: (Error & { readonly code: number; readonly domain: string }) | null;
}

/**
 * The system share sheet: hands text, URLs and images to other apps or to system actions (Copy,
 * AirDrop, Save to Photos…).
 *
 * It is a page; present it with `presentViewController()`. The items to share are given at
 * construction and cannot be replaced afterwards. **Each sheet is used once**; create a new one for
 * every share.
 *
 * ```js
 * const sheet = new UIActivityViewController(['Check this out', new URL('https://example.com')]);
 * sheet.addEventListener('complete', (e) => {
 *   const { completed } = /** @type {UIActivityViewControllerCompletionEvent} *\/ (e);
 *   console.log(completed ? 'Shared' : 'Not shared');
 * });
 * vc.presentViewController(sheet, { animated: true });
 * ```
 */
declare class UIActivityViewController extends UIViewController {
  /**
   * `activityItems` can contain strings (text), `URL`s (web addresses) and `UIImage`s (images).
   * Anything else throws `TypeError`.
   */
  constructor(activityItems: ReadonlyArray<string | URL | UIImage>);
  addEventListener(
    type: UIActivityViewControllerEventType | UIPresentationEventType | (string & {}),
    callback: EventListener | null,
    options?: AddEventListenerOptions,
  ): void;

  /** System actions to leave out of the sheet. Defaults to `null`: nothing is excluded. */
  excludedActivityTypes: UIActivityType[] | null;
  /** Sections hidden as a whole. Defaults to an empty array. */
  excludedActivitySectionTypes: UIActivitySectionTypes[];
  /**
   * Defaults to `true`: the system may show one action enlarged at the top of the sheet. `false`
   * disallows it.
   */
  allowsProminentActivity: boolean;
}
