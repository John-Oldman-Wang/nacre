// Accessibility, second part: what the screen reader takes from every view beyond its name. The
// role (Web ARIA names), whether it can be checked and is, the actions it offers, the action event,
// performing an action, and the screen reader's focus.
//
// Role, checked and actions are state: what is written is read back, writable while free, set on
// native when attached. A misspelled name logs a warning and leaves the value unchanged; a wrong
// shape throws TypeError.

/**
 * What the screen reader calls a view. Web ARIA role names, plus four Android has that ARIA lacks
 * (`'togglebutton'`, `'pager'`, `'scrollview'`, `'horizontalscrollview'`).
 */
type AccessibilityRole =
  | 'none' | 'button' | 'togglebutton' | 'checkbox' | 'radio' | 'switch' | 'img' | 'textbox' | 'slider'
  | 'progressbar' | 'combobox' | 'spinbutton' | 'list' | 'grid' | 'tablist' | 'pager' | 'scrollview'
  | 'horizontalscrollview';

/**
 * The standard accessibility actions that take no arguments. `'dragStart'`, `'dragDrop'` and
 * `'dragCancel'` only exist from Android 12, `'showTextSuggestions'` from Android 13.
 */
type AccessibilityAction =
  | 'accessibilityFocus' | 'clearAccessibilityFocus' | 'clearFocus' | 'clearSelection' | 'click' | 'collapse'
  | 'contextClick' | 'copy' | 'cut' | 'dismiss' | 'expand' | 'focus' | 'hideTooltip' | 'imeEnter' | 'longClick'
  | 'pageDown' | 'pageLeft' | 'pageRight' | 'pageUp' | 'paste' | 'pressAndHold' | 'scrollBackward' | 'scrollDown'
  | 'scrollForward' | 'scrollLeft' | 'scrollRight' | 'scrollUp' | 'select' | 'showOnScreen' | 'showTooltip'
  | 'dragStart' | 'dragDrop' | 'dragCancel' | 'showTextSuggestions';

/** One entry of `accessibilityActions` as written: a standard action, or a custom one. */
type AccessibilityActionInit =
  | { action: AccessibilityAction; label?: string | null; custom?: undefined }
  | { custom: string; label: string; action?: undefined };

/** One entry of `accessibilityActions` as read back. */
type AccessibilityActionEntry =
  | { readonly action: AccessibilityAction; readonly label: string | null }
  | { readonly custom: string; readonly label: string };

interface AccessibilityActionEventInit extends EventInit {
  action?: AccessibilityAction | null;
  custom?: string | null;
}

/**
 * The screen reader (or JS, through `performAccessibilityAction`) asks a view to do an action.
 * Dispatched on the spot; `preventDefault()` skips the system's default step and tells the screen
 * reader it was handled. Exactly one of `action` and `custom` is non-null.
 */
declare class AccessibilityActionEvent extends Event {
  /** `init` must give exactly one of `action` and `custom`, otherwise TypeError. */
  constructor(type: string, init: AccessibilityActionEventInit);
  /** The standard action, or `null` for a custom one. */
  readonly action: AccessibilityAction | null;
  /** The custom action's name, or `null` for a standard one. */
  readonly custom: string | null;
}

interface ViewEventMap {
  /** An action was asked of this view. Dispatched on the spot, cancelable. */
  'accessibilityaction': AccessibilityActionEvent;
  /** The screen reader's focus moved onto this view. Dispatched on the next turn. */
  'accessibilityfocus': Event;
  /** The screen reader's focus left this view. Dispatched on the next turn. */
  'accessibilityblur': Event;
}

interface View {
  /**
   * What the screen reader calls this view. `null` (default) keeps the view's own (a text field is
   * a text field, an image an image). Only changes what is announced, not how the view behaves.
   */
  accessibilityRole: AccessibilityRole | null;
  /**
   * Whether it can be checked and is: `null` (default) cannot be checked; `true` / `false` checked
   * or not; `'partial'` partly (Android 16 and later; on older systems writing it logs a warning).
   */
  accessibilityChecked: boolean | 'partial' | null;
  /**
   * The actions offered to the screen reader on top of the ones the system adds (click and long
   * click when the view can be clicked). A standard action with a `label` changes how it is
   * announced; a custom action appears in the screen reader's actions menu. Reads back a frozen
   * copy. Defaults to an empty array.
   */
  get accessibilityActions(): readonly AccessibilityActionEntry[];
  set accessibilityActions(value: Iterable<AccessibilityActionInit>);
  /** Whether the screen reader's focus is on this view; `null` while free. */
  readonly isAccessibilityFocused: boolean | null;
  /**
   * Does a standard action as the screen reader would: dispatches `accessibilityaction` on the
   * spot, then (unless canceled) the system's default step. Returns whether it was handled.
   * `'accessibilityFocus'` only works while the screen reader is on. Throws InvalidStateError while
   * free.
   */
  performAccessibilityAction(action: AccessibilityAction): boolean;
}
