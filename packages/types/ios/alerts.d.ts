// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// System alerts and the share sheet: UIAlertController (alerts and action sheets), UIAlertAction
// (a button on an alert) and UIActivityViewController (the system share sheet).
// Both controllers are pages; present them with `presentViewController()`.

/**
 * The style of a button on an alert.
 *
 * - `default`: a normal button
 * - `cancel`: cancel. At most one per alert; the system puts it in a fixed position. An action
 *   sheet presented from a source does not show it
 * - `destructive`: an action that deletes something and cannot be undone; its title is red
 */
type UIAlertActionStyle = 'default' | 'cancel' | 'destructive';

/**
 * The style of an alert.
 *
 * - `alert`: an alert in the middle of the screen; can have text fields
 * - `actionSheet`: an action sheet; cannot have text fields. With a source
 *   (`popoverPresentationController`) it is presented from the source; without one, in the
 *   middle of the screen
 */
type UIAlertControllerStyle = 'actionSheet' | 'alert';

/**
 * How severe an alert is. `critical` means the user must deal with it right away; the system may
 * show it in a more prominent style.
 */
type UIAlertControllerSeverity = 'default' | 'critical';

/** The event names of an alert button. There is only one: the user tapped this button. */
type UIAlertActionEventType = 'click';

/** The event object for each event name on an alert button. */
interface UIAlertActionEventMap {
  'click': Event;
}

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
  addEventListener<K extends keyof UIAlertActionEventMap>(
    type: K,
    callback: ((event: UIAlertActionEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof UIAlertActionEventMap>(
    type: K,
    callback: ((event: UIAlertActionEventMap[K]) => void) | null,
  ): void;

  /** The text on the button. */
  readonly title: string;
  readonly style: UIAlertActionStyle;
  /** Defaults to `true`. When `false`, the button is grayed out and cannot be tapped. */
  isEnabled: boolean;
}

/**
 * The event object for each event name on an alert. None of the page's other events are
 * dispatched on an alert; only the inherited `traitchange` is.
 */
interface UIAlertControllerEventMap {
  'traitchange': UITraitChangeEvent;
}

/**
 * A system alert: an alert in the middle of the screen (`alert`) or an action sheet
 * (`actionSheet`). On iPhone an action sheet is presented from the source set on
 * `popoverPresentationController`; without a source it is also in the middle of the screen.
 *
 * It is a page with **no constructor**: create it with
 * `UIAlertController.alertControllerWithTitle()` and present it with
 * `presentViewController()`. Read and write the title through the inherited `title`.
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
  addEventListener<K extends keyof UIAlertControllerEventMap>(
    type: K,
    callback: ((event: UIAlertControllerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof UIAlertControllerEventMap>(
    type: K,
    callback: ((event: UIAlertControllerEventMap[K]) => void) | null,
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
 * The event object for each event name on the share sheet: its own `complete`, plus the page's
 * `traitchange` and the three modal events. The page's four appearance events are not dispatched
 * on the share sheet.
 */
interface UIActivityViewControllerEventMap
  extends Omit<UIViewControllerEventMap, UIViewControllerAppearanceEventType> {
  'complete': UIActivityViewControllerCompletionEvent;
}

/**
 * The data carried by the `complete` event.
 */
declare class UIActivityViewControllerCompletionEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UIActivityViewControllerCompletionEvent, 'activityType' | 'completed' | 'activityError'>>);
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
  /**
   * The error the system gave when the action failed, with the raw `code` and `domain`; `null` when
   * there is none.
   */
  readonly activityError: NSError | null;
}

/**
 * The system share sheet: hands text, URLs and images to other apps or to system actions (Copy,
 * AirDrop, Save to Photos…).
 *
 * It is a page; present it with `presentViewController()`. The items to share are given at
 * construction and cannot be replaced afterwards. **Each sheet is used once**; create a new one
 * for every share.
 *
 * ```js
 * const sheet = new UIActivityViewController(['Check this out', new URL('https://example.com')]);
 * sheet.addEventListener('complete', (e) => {
 *   console.log(e.completed ? 'Shared' : 'Not shared');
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
  addEventListener<K extends keyof UIActivityViewControllerEventMap>(
    type: K,
    callback: ((event: UIActivityViewControllerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are treated as custom events: `dispatchEvent` is a public API, so JS can dispatch
   * its own events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof UIActivityViewControllerEventMap>(
    type: K,
    callback: ((event: UIActivityViewControllerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;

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
