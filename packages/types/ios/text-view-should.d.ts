// Events on a multi-line text view where "the system asks on the spot": beforefocus,
// beforeblur, beforeinput, linkclick.

/** A multi-line text view's `linkclick`: the user tapped a link in the attributed text. */
declare class UITextViewLinkClickEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UITextViewLinkClickEvent, 'url' | 'range'>>);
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

// Merged into the multi-line text view's event map
interface UITextViewEventMap {
  'beforefocus': Event;
  'beforeblur': Event;
  'beforeinput': UITextBeforeInputEvent;
  'linkclick': UITextViewLinkClickEvent;
}
