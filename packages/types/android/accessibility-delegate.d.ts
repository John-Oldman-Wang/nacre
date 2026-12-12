// Accessibility, second and third parts: what the screen reader takes from every view beyond its
// name. The role (Web ARIA names) and its description, whether it can be checked and is, whether it
// is selected and expanded, the range of a slider or progress bar, its place in a collection, the
// actions it offers (adding, relabeling and removing; the standard ones that take arguments too),
// the action event, performing an action, and the screen reader's focus.
//
// All of these are state: what is written is read back, writable while free, set on native when
// attached (isSelected is also changed by the system: a parent passes it down). A misspelled name
// logs a warning and leaves the value unchanged; a wrong shape throws TypeError, a value out of range
// RangeError. Members an older system lacks are ignored there like unknown keys.

/**
 * What the screen reader calls a view. Web ARIA role names, plus four Android has that ARIA lacks
 * (`'togglebutton'`, `'pager'`, `'scrollview'`, `'horizontalscrollview'`).
 */
type AccessibilityRole =
  | 'none' | 'button' | 'togglebutton' | 'checkbox' | 'radio' | 'switch' | 'img' | 'textbox' | 'slider'
  | 'progressbar' | 'combobox' | 'spinbutton' | 'list' | 'grid' | 'tablist' | 'pager' | 'scrollview'
  | 'horizontalscrollview';

/**
 * The standard accessibility actions. `'dragStart'`, `'dragDrop'` and `'dragCancel'` only exist
 * from Android 12, `'showTextSuggestions'` from Android 13, `'scrollInDirection'` from Android 14.
 * Those listed in `AccessibilityActionArgumentsMap` take arguments.
 */
type AccessibilityAction =
  | 'accessibilityFocus' | 'clearAccessibilityFocus' | 'clearFocus' | 'clearSelection' | 'click' | 'collapse'
  | 'contextClick' | 'copy' | 'cut' | 'dismiss' | 'expand' | 'focus' | 'hideTooltip' | 'imeEnter' | 'longClick'
  | 'moveWindow' | 'nextAtMovementGranularity' | 'nextHtmlElement' | 'pageDown' | 'pageLeft' | 'pageRight'
  | 'pageUp' | 'paste' | 'pressAndHold' | 'previousAtMovementGranularity' | 'previousHtmlElement'
  | 'scrollBackward' | 'scrollDown' | 'scrollForward' | 'scrollLeft' | 'scrollRight' | 'scrollToPosition'
  | 'scrollUp' | 'select' | 'setProgress' | 'setSelection' | 'setText' | 'showOnScreen' | 'showTooltip'
  | 'dragStart' | 'dragDrop' | 'dragCancel' | 'showTextSuggestions' | 'scrollInDirection';

/** How far `nextAtMovementGranularity` / `previousAtMovementGranularity` move. */
type AccessibilityMovementGranularity = 'character' | 'word' | 'line' | 'paragraph' | 'page';

/** Which way `scrollInDirection` scrolls. */
type AccessibilityScrollDirection = 'backward' | 'forward' | 'left' | 'up' | 'right' | 'down';

/**
 * The arguments of the standard actions that take them, as `performAccessibilityAction` takes them.
 * Lengths are dp, durations milliseconds, text positions UTF-16 indices.
 */
interface AccessibilityActionArgumentsMap {
  /** Required: the new text (`null` is an empty string). */
  setText: { text: string | null };
  /** Both or neither; neither (or both `null`) removes the selection. */
  setSelection: { start?: number | null; end?: number | null } | undefined;
  /** Required: the new value, in the units of `accessibilityRangeInfo`. */
  setProgress: { value: number };
  /** `row` required, `column` optional (`null` is not given). */
  scrollToPosition: { row: number; column?: number | null };
  /** Required: the new position on the screen, in dp. */
  moveWindow: { x: number; y: number };
  /** `granularity` required; `extendSelection` defaults to `false`. */
  nextAtMovementGranularity: { granularity: AccessibilityMovementGranularity; extendSelection?: boolean };
  /** `granularity` required; `extendSelection` defaults to `false`. */
  previousAtMovementGranularity: { granularity: AccessibilityMovementGranularity; extendSelection?: boolean };
  /** Required: the HTML element name to move to (such as `'BUTTON'`). */
  nextHtmlElement: { element: string };
  /** Required: the HTML element name to move to (such as `'BUTTON'`). */
  previousHtmlElement: { element: string };
  /** Required: the direction. Android 14 and later. */
  scrollInDirection: { direction: AccessibilityScrollDirection };
  /** Optional: how long to hold, in milliseconds (`null` is the system's). */
  pressAndHold: { duration?: number | null } | undefined;
  /**
   * Optional: how far, as a share of the visible area (1 is one screenful, `null` the system's).
   * Android 15 and later; ignored before.
   */
  scrollForward: { amount?: number | null } | undefined;
  /** As `scrollForward`. */
  scrollBackward: { amount?: number | null } | undefined;
  /** As `scrollForward`. */
  scrollUp: { amount?: number | null } | undefined;
  /** As `scrollForward`. */
  scrollDown: { amount?: number | null } | undefined;
  /** As `scrollForward`. */
  scrollLeft: { amount?: number | null } | undefined;
  /** As `scrollForward`. */
  scrollRight: { amount?: number | null } | undefined;
}

/**
 * `AccessibilityActionEvent.arguments`: a frozen object whose members depend on the action (see
 * `AccessibilityActionArgumentsMap`). A member the screen reader did not give is `null`.
 */
interface AccessibilityActionArguments {
  /** `setText`: the new text. */
  readonly text?: string;
  /** `setSelection`: start of the selection; `null` with `end` `null` removes it. */
  readonly start?: number | null;
  /** `setSelection`: end of the selection. */
  readonly end?: number | null;
  /** `setProgress`: the new value. */
  readonly value?: number | null;
  /** `scrollToPosition`: the row. */
  readonly row?: number | null;
  /** `scrollToPosition`: the column. */
  readonly column?: number | null;
  /** `moveWindow`: the new position on the screen, in dp. */
  readonly x?: number | null;
  /** `moveWindow`: the new position on the screen, in dp. */
  readonly y?: number | null;
  /** `nextAtMovementGranularity` / `previousAtMovementGranularity`. */
  readonly granularity?: AccessibilityMovementGranularity | null;
  /** `nextAtMovementGranularity` / `previousAtMovementGranularity`: extend the selection too. */
  readonly extendSelection?: boolean;
  /** `nextHtmlElement` / `previousHtmlElement`: the HTML element name. */
  readonly element?: string | null;
  /** `scrollInDirection`. */
  readonly direction?: AccessibilityScrollDirection | null;
  /** `pressAndHold`: milliseconds. */
  readonly duration?: number | null;
  /** The six scroll actions (Android 15 and later): share of the visible area. */
  readonly amount?: number | null;
}

/**
 * One entry of `accessibilityActions` as written: a standard action (with the words the screen
 * reader says for it), a standard action the system adds that is taken away from the screen reader
 * (`remove: true`), or a custom one.
 */
type AccessibilityActionInit =
  | { action: AccessibilityAction; label?: string | null; remove?: false; custom?: undefined }
  | { action: AccessibilityAction; remove: true; label?: null; custom?: undefined }
  | { custom: string; label: string; action?: undefined; remove?: undefined };

/** One entry of `accessibilityActions` as read back. */
type AccessibilityActionEntry =
  | { readonly action: AccessibilityAction; readonly label: string | null; readonly remove?: undefined }
  | { readonly action: AccessibilityAction; readonly remove: true; readonly label?: undefined }
  | { readonly custom: string; readonly label: string; readonly remove?: undefined };

interface AccessibilityActionEventInit extends EventInit {
  action?: AccessibilityAction | null;
  custom?: string | null;
  /** Stored as a frozen copy. */
  arguments?: object | null;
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
  /**
   * The action's arguments, frozen: for the actions in `AccessibilityActionArgumentsMap`, an object
   * with that action's members; `null` for the others and for custom actions.
   */
  readonly arguments: AccessibilityActionArguments | null;
}

/**
 * How the screen reader reads a range: whole numbers, decimals, a percentage; or
 * `'indeterminate'` (Android 16 and later), a progress bar without a value.
 */
type AccessibilityRangeType = 'int' | 'float' | 'percent' | 'indeterminate';

/** `accessibilityRangeInfo` as written. */
type AccessibilityRangeInfoInit =
  | { type: 'int' | 'float' | 'percent'; min?: number | null; max?: number | null; current: number }
  | { type: 'indeterminate'; min?: null; max?: null; current?: null };

/** `accessibilityRangeInfo` as read back. `min` / `max` `null`: no limit. */
type AccessibilityRangeInfo =
  | { readonly type: 'int' | 'float' | 'percent'; readonly min: number | null; readonly max: number | null;
      readonly current: number }
  | { readonly type: 'indeterminate'; readonly min: null; readonly max: null; readonly current: null };

/** How many items of a collection can be selected at once. */
type AccessibilitySelectionMode = 'none' | 'single' | 'multiple';

/** `accessibilityCollectionInfo` as written. Counts are whole numbers; `null` is not known. */
interface AccessibilityCollectionInfoInit {
  rowCount?: number | null;
  columnCount?: number | null;
  isHierarchical?: boolean;
  selectionMode?: AccessibilitySelectionMode;
  /** Android 15 and later; ignored before. */
  itemCount?: number | null;
  /** Android 15 and later; ignored before. */
  importantForAccessibilityItemCount?: number | null;
}

/** `accessibilityCollectionInfo` as read back. */
interface AccessibilityCollectionInfo {
  /** Rows; `null` is not known. */
  readonly rowCount: number | null;
  /** Columns; `null` is not known. */
  readonly columnCount: number | null;
  /** A tree (items have items of their own). */
  readonly isHierarchical: boolean;
  readonly selectionMode: AccessibilitySelectionMode;
  /** All items; `null` is not known. Android 15 and later; not there before. */
  readonly itemCount?: number | null;
  /**
   * The items the screen reader counts (not headings or dividers); `null` is not known. Android 15
   * and later; not there before.
   */
  readonly importantForAccessibilityItemCount?: number | null;
}

/** The sort order of a column, for its heading. */
type AccessibilitySortDirection = 'none' | 'ascending' | 'descending' | 'other';

/** `accessibilityCollectionItemInfo` as written. Indices from 0, spans from 1. */
interface AccessibilityCollectionItemInfoInit {
  /** Defaults to 0. */
  rowIndex?: number;
  /** Defaults to 1. */
  rowSpan?: number;
  /** Defaults to 0. */
  columnIndex?: number;
  /** Defaults to 1. */
  columnSpan?: number;
  /** Android 13 and later; ignored before. */
  rowTitle?: string | null;
  /** Android 13 and later; ignored before. */
  columnTitle?: string | null;
  /** Android 16 QPR2 and later; ignored before. Defaults to `'none'`. */
  sortDirection?: AccessibilitySortDirection;
}

/** `accessibilityCollectionItemInfo` as read back. */
interface AccessibilityCollectionItemInfo {
  readonly rowIndex: number;
  readonly rowSpan: number;
  readonly columnIndex: number;
  readonly columnSpan: number;
  /** Android 13 and later; not there before. */
  readonly rowTitle?: string | null;
  /** Android 13 and later; not there before. */
  readonly columnTitle?: string | null;
  /** Android 16 QPR2 and later; not there before. */
  readonly sortDirection?: AccessibilitySortDirection;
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
   * announced; `remove: true` takes one the system adds away from the screen reader (JS can still
   * do it); a custom action appears in the screen reader's actions menu. Reads back a frozen copy.
   * Defaults to an empty array.
   */
  get accessibilityActions(): readonly AccessibilityActionEntry[];
  set accessibilityActions(value: Iterable<AccessibilityActionInit>);
  /**
   * What the screen reader calls this view instead of the role's own name (`'标签页'`, `'链接'`).
   * Defaults to `null`.
   */
  accessibilityRoleDescription: string | null;
  /**
   * The value of a slider or progress bar, and its limits. `null` (default) is none. Reads back a
   * frozen copy.
   */
  get accessibilityRangeInfo(): AccessibilityRangeInfo | null;
  set accessibilityRangeInfo(value: AccessibilityRangeInfoInit | null);
  /**
   * Whether it is selected (the current tab). Writing it also writes it on every descendant, when
   * the value changes. Defaults to `false`.
   */
  isSelected: boolean;
  /**
   * Whether it is expanded: `true` fully, `'partial'` partly, `false` collapsed, `null` (default)
   * not something that expands. Android 16 and later; older systems do not have this property.
   */
  accessibilityExpanded?: boolean | 'partial' | null;
  /** On a container: the collection its items make up. `null` (default) is none. */
  get accessibilityCollectionInfo(): AccessibilityCollectionInfo | null;
  set accessibilityCollectionInfo(value: AccessibilityCollectionInfoInit | null);
  /** On an item: where it is in its container's collection. `null` (default) is none. */
  get accessibilityCollectionItemInfo(): AccessibilityCollectionItemInfo | null;
  set accessibilityCollectionItemInfo(value: AccessibilityCollectionItemInfoInit | null);
  /** Whether the screen reader's focus is on this view; `null` while free. */
  readonly isAccessibilityFocused: boolean | null;
  /**
   * Does a standard action as the screen reader would: dispatches `accessibilityaction` on the
   * spot, then (unless canceled) the system's default step. Returns whether it was handled.
   * `'accessibilityFocus'` only works while the screen reader is on. Throws InvalidStateError while
   * free; wrong arguments throw TypeError or RangeError first.
   */
  performAccessibilityAction<A extends keyof AccessibilityActionArgumentsMap>(
    action: A, ...args: undefined extends AccessibilityActionArgumentsMap[A]
      ? [arguments?: AccessibilityActionArgumentsMap[A] | null]
      : [arguments: AccessibilityActionArgumentsMap[A]]): boolean;
  performAccessibilityAction(action: Exclude<AccessibilityAction, keyof AccessibilityActionArgumentsMap>): boolean;
}
