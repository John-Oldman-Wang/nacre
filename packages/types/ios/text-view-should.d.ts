// Events on a multi-line text view where "the system asks on the spot": beforefocus,
// beforeblur, beforeinput, linkclick.

/**
 * A multi-line text view's `beforeinput`: which range this change intends to replace, and with
 * what.
 */
interface UITextViewBeforeInputEvent extends Event {
  /**
   * The range to be replaced, in UTF-16 code units, matching JS string indices.
   * When inserting, `length` is 0; when deleting, it is the length deleted.
   */
  readonly range: NSRange;
  /** The text to put in. An empty string when deleting; the whole pasted content when pasting. */
  readonly replacementString: string;
}

/** A multi-line text view's `linkclick`: the user tapped a link in the attributed text. */
interface UITextViewLinkClickEvent extends Event {
  /** The link's address. */
  readonly url: string;
  /** The link's range in the text, in UTF-16 code units. */
  readonly range: NSRange;
}

/**
 * The four cancelable events on a multi-line text view, dispatched synchronously; the system
 * decides whether to proceed only after the listeners have run:
 *
 * | Event | The system is asking | Effect of canceling |
 * | --- | --- | --- |
 * | `beforefocus` | Whether to start editing | No editing; `becomeFirstResponder()` returns `false` |
 * | `beforeblur` | Whether to end editing | Focus stays; `resignFirstResponder()` returns `false` |
 * | `beforeinput` | Whether to allow this change | Text unchanged |
 * | `linkclick` | A link was tapped; whether to open it | It is not opened |
 */
type UITextViewShouldEventType = 'beforefocus' | 'beforeblur' | 'beforeinput' | 'linkclick';

interface UITextView {
  addEventListener(
    type: 'beforeinput',
    callback: EventListener<UITextViewBeforeInputEvent> | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(
    type: 'linkclick',
    callback: EventListener<UITextViewLinkClickEvent> | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(
    type: UITextViewShouldEventType,
    callback: EventListener | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener(type: 'beforeinput', callback: EventListener<UITextViewBeforeInputEvent> | null): void;
  removeEventListener(type: 'linkclick', callback: EventListener<UITextViewLinkClickEvent> | null): void;
  removeEventListener(type: UITextViewShouldEventType, callback: EventListener | null): void;
  // The overloads above hide the inherited one; add it back here so other events can still be
  // removed as before
  removeEventListener(type: string, callback: EventListener | null): void;
}
