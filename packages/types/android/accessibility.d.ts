// Accessibility: what the screen reader (TalkBack) reads on View, and
// application.accessibilityManager (AccessibilityManager).
//
// Everything on View here is state: written while free, it is set on the native object when the
// view is attached, and it reads back what was written. Java's labelFor and
// accessibilityTraversalBefore / After take another view's id; here they take the view itself.

// ---- State on View ----

/**
 * Whether the screen reader stops on a view:
 * - `'auto'`: the system decides by clickability and text; a view with a `contentDescription`,
 *   `stateDescription` or `accessibilityPaneTitle` counts as a stop
 * - `'yes'`, `'no'`
 * - `'noHideDescendants'`: skips it together with everything inside it (set it on the content
 *   behind an overlay)
 */
type ImportantForAccessibility = 'auto' | 'yes' | 'no' | 'noHideDescendants';

/**
 * Whether the screen reader reads changes to a view on its own: `'polite'` after what it is
 * reading, `'assertive'` interrupting it.
 */
type AccessibilityLiveRegion = 'none' | 'polite' | 'assertive';

/** Whether a view is hidden from accessibility services other than the screen reader. */
type AccessibilityDataSensitive = 'auto' | 'yes' | 'no';

interface View {
  /** The name the screen reader reads: what it is. Set it on icon-only buttons. Defaults to `null`. */
  contentDescription: string | null;
  /** State text (`'On'`, `'item 1 of 3'`), read after the name. Defaults to `null`. */
  stateDescription: string | null;
  /**
   * A one-line hint shown on long press or mouse hover; the screen reader reads it when there is no
   * name. Defaults to `null`.
   */
  tooltipText: string | null;
  /**
   * The title of an overlay or panel: the screen reader reads it when the view appears, disappears
   * or the title changes. Defaults to `null`.
   */
  accessibilityPaneTitle: string | null;
  /** Marks it as a heading: screen reader users can jump from heading to heading. Defaults to `false`. */
  isAccessibilityHeading: boolean;
  /**
   * The screen reader stops on it as one unit, reading what is inside it together. Defaults to
   * `false`.
   */
  isScreenReaderFocusable: boolean;
  /** Defaults to `'none'`. */
  accessibilityLiveRegion: AccessibilityLiveRegion;
  /** Android 14 and later; older systems do not have this property. Defaults to `'auto'`. */
  accessibilityDataSensitive?: AccessibilityDataSensitive;
  /**
   * The view (such as a text input) this text is the label of: the screen reader reads it when it
   * stops on that view. Takes effect only when both are in the same activity. Defaults to `null`.
   */
  labelFor: View | null;
  /**
   * Reading order: the screen reader reads this view before that one. Takes effect only when both
   * are in the same activity. Defaults to `null`.
   */
  accessibilityTraversalBefore: View | null;
  /**
   * Reading order: the screen reader reads this view after that one. Takes effect only when both
   * are in the same activity. Defaults to `null`.
   */
  accessibilityTraversalAfter: View | null;
  /**
   * Whether the screen reader stops on it. Defaults to `'auto'`; `TextView` (and so `EditText`) and
   * `RecyclerView` default to `'yes'`.
   */
  importantForAccessibility: ImportantForAccessibility;
}

// ---- AccessibilityManager ----

/** What a piece of UI contains, for `getRecommendedTimeoutMillis`. */
type AccessibilityContent = 'icons' | 'text' | 'controls';

/** The event object for each event name on the accessibility manager. */
interface AccessibilityManagerEventMap {
  /** `isEnabled` changed. Dispatched on the next turn. */
  'enabledchange': Event;
  /** `isTouchExplorationEnabled` changed. Dispatched on the next turn. */
  'touchexplorationenabledchange': Event;
}

/** The accessibility services' state. There is one; use `application.accessibilityManager`. */
declare class AccessibilityManager extends EventTarget {
  /** Only the runtime provides it; use `application.accessibilityManager`. */
  private constructor();
  /**
   * Whether some accessibility service is on: the screen reader, Switch Access, but also password
   * managers and the like. Changes come with `enabledchange`.
   */
  readonly isEnabled: boolean;
  /**
   * Whether explore by touch is on: `true` whenever the screen reader (TalkBack) is on. Changes
   * come with `touchexplorationenabledchange`.
   */
  readonly isTouchExplorationEnabled: boolean;
  /**
   * How long a piece of UI that goes away by itself should stay, in milliseconds: longer than
   * `originalTimeout` when the user set "Time to take action" in the accessibility settings.
   * `originalTimeout` is in milliseconds, 0 to 2147483647 (otherwise a `RangeError`);
   * `uiContentFlags` is what the UI contains.
   */
  getRecommendedTimeoutMillis(originalTimeout: number, uiContentFlags: readonly AccessibilityContent[]): number;
  /** Interrupts what the screen reader is reading. Does nothing when no accessibility service is on. */
  interrupt(): void;

  addEventListener<K extends keyof AccessibilityManagerEventMap>(
    type: K,
    callback: ((event: AccessibilityManagerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /** Custom events: names the runtime does not know are JS's own events, dispatched with `dispatchEvent`. */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof AccessibilityManagerEventMap>(
    type: K,
    callback: ((event: AccessibilityManagerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface Application {
  /** The accessibility services' state. The same object on each read. */
  readonly accessibilityManager: AccessibilityManager;
}
