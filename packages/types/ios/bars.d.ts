// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Two bar-shaped views: the toolbar and the search bar.

/**
 * The light or dark style of a bar.
 *
 * - `'default'`: follows the system's light or dark appearance
 * - `'black'`: a dark bar
 *
 * ObjC's other two values (`blackOpaque` / `blackTranslucent`) are deprecated since iOS 13 and
 * not bound.
 */
type UIBarStyle = 'default' | 'black';

/**
 * The style of a search bar.
 *
 * - `'default'`: currently the same as `'prominent'`
 * - `'prominent'`: the search bar has its own background
 * - `'minimal'`: no background, just the text field
 */
type UISearchBarStyle = 'default' | 'prominent' | 'minimal';

/**
 * Search bar events.
 *
 * - `'focus'`: editing began (it gained focus and the keyboard came up)
 * - `'blur'`: editing ended (it gave up focus)
 * - `'input'`: the user changed the text, including by tapping the clear button. Not dispatched
 *   when code writes `text`
 * - `'search'`: the "Search" key on the keyboard was tapped
 * - `'cancel'`: the cancel button was tapped
 * - `'bookmarkclick'`: the bookmark button was tapped
 * - `'resultslistclick'`: the results list button was tapped
 * - `'scopechange'`: the user switched scope buttons. Not dispatched when code writes
 *   `selectedScopeButtonIndex`
 */
type UISearchBarEventType =
  | 'focus' | 'blur' | 'input' | 'search'
  | 'cancel' | 'bookmarkclick' | 'resultslistclick'
  | 'scopechange';

/** The event object for each event name on a search bar. */
interface UISearchBarEventMap extends UIViewEventMap {
  'focus': Event;
  'blur': Event;
  'input': Event;
  'search': Event;
  'cancel': Event;
  'bookmarkclick': Event;
  'resultslistclick': Event;
  'scopechange': Event;
}

/**
 * A toolbar: a horizontal bar holding `UIBarButtonItem`s from left to right.
 *
 * ```js
 * const toolbar = new UIToolbar();
 * const add = UIBarButtonItem.systemItem('add');
 * add.addEventListener('click', () => createNote());
 * toolbar.items = [add, UIBarButtonItem.flexibleSpace(), UIBarButtonItem.systemItem('trash')];
 * ```
 *
 * A new toolbar's `frame` is 0 × 0. It wants to be 48 pt tall and has no preferred width: when
 * positioning with Auto Layout, constrain only the left, right and top (or bottom), with no
 * height; when positioning with `frame`, call `sizeToFit()` once after giving it a width.
 *
 * It is not a control and has no events of its own. Taps come from each `UIBarButtonItem`
 * inside it.
 */
declare class UIToolbar extends UIView {
  constructor();

  /**
   * The items on the toolbar, left to right. Defaults to an empty array.
   *
   * What you read is a snapshot; `push`ing into it does not affect the toolbar. To change it,
   * assign the whole array again. Writing `null` clears it. Space between items is taken up by
   * the `UIBarButtonItem.flexibleSpace()` and `fixedSpace()` items.
   */
  get items(): UIBarButtonItem[];
  set items(value: readonly UIBarButtonItem[] | null);
  /**
   * Replaces the items. With `animated` `true`, new items fade in, removed ones fade out and the
   * remaining ones move to their new positions; the `items` property is the new set right away.
   */
  setItems(items: readonly UIBarButtonItem[] | null, options?: { animated?: boolean }): void;

  /** Defaults to `'default'`. */
  barStyle: UIBarStyle;
  /** Whether the bar's background is translucent. Defaults to `true`. */
  isTranslucent: boolean;

  /**
   * The color of the items (text and icons). Always has a value when read: if never set, it is
   * the color inherited from enclosing views; writing `null` goes back to inheriting.
   */
  get tintColor(): string;
  set tintColor(value: ColorValue | null);
  /** The bar's own background color. Defaults to `null`, which uses the system background. */
  get barTintColor(): string | null;
  set barTintColor(value: ColorValue | null);
}

/**
 * A search bar: a text field with a magnifying-glass icon, plus an optional cancel button,
 * bookmark button and a row of scope buttons.
 *
 * ```js
 * const search = new UISearchBar();
 * search.placeholder = 'Search cities';
 * search.addEventListener('input', () => filter(search.text));
 * search.addEventListener('search', () => {
 *   search.resignFirstResponder();   // dismiss the keyboard
 *   runSearch(search.text);
 * });
 * ```
 *
 * A new search bar's `frame` is 0 × 0. It wants to be 64 pt tall (98 with a `prompt`, 111 with
 * the scope bar shown) and has no preferred width: when positioning with Auto Layout, constrain
 * only the left, right and top, with no height.
 *
 * It is not a control. Events come from the search bar itself (see `UISearchBarEventType`) and
 * carry no data: read `text` and `selectedScopeButtonIndex` when an event arrives.
 *
 * Show and dismiss the keyboard with the inherited `becomeFirstResponder()` /
 * `resignFirstResponder()`.
 */
declare class UISearchBar extends UIView {
  constructor();

  /**
   * The text in the text field. An empty string if nothing was entered. Writing it from code does
   * not dispatch `input`.
   */
  text: string;
  /**
   * The gray text shown when there is no content. Defaults to `null`.
   *
   * Writing `null` and writing an empty string both clear it. Whether it then reads back as
   * `null` or an empty string depends on which one the clearing write used; to check whether
   * there is one, use `!search.placeholder`.
   */
  placeholder: string | null;
  /**
   * A line of explanation above the text field. Defaults to `null`. A search bar with one is taller
   * (98 pt).
   */
  prompt: string | null;
  /**
   * The text field inside the search bar. Its `text`, `placeholder` and nine keyboard settings
   * (`keyboardType`, `returnKeyType`…) are shared with the search bar: whichever side you write,
   * the other reads the same value.
   *
   * Its `clearButtonMode` defaults to `'always'`.
   */
  readonly searchTextField: UITextField;

  /**
   * The keyboard layout. Defaults to `'default'`.
   *
   * These nine keyboard settings are the same set as the properties of the same names on
   * `UITextField` and `UITextView`, with the same values. An unknown value does not throw: a
   * warning is logged and the old value stays.
   */
  keyboardType: UIKeyboardType;
  /** What the Return key shows. Defaults to `'search'` ("Search") on a search bar. */
  returnKeyType: UIReturnKeyType;
  /**
   * Whether the keyboard is light or dark. Defaults to `'default'`, following the system.
   * `'alert'` is an alias of `'dark'`: it can be written and reads back as `'dark'`.
   */
  keyboardAppearance: UIKeyboardAppearance;
  /** The Return key is grayed out when there is no content. Defaults to `true` on a search bar. */
  enablesReturnKeyAutomatically: boolean;
  /** Shows typed characters as dots. Defaults to `false`. */
  isSecureTextEntry: boolean;
  /** Automatic capitalization. Defaults to `'sentences'`. */
  autocapitalizationType: UITextAutocapitalizationType;
  /** Autocorrection. Defaults to `'no'` on a search bar. */
  autocorrectionType: UITextAutocorrectionType;
  /** Spell checking. Defaults to `'default'`. */
  spellCheckingType: UITextSpellCheckingType;
  /**
   * Tells the system what kind of content goes here, for AutoFill. `null` if never set; writing
   * `null` clears it.
   */
  textContentType: UITextContentType | null;

  /** Defaults to `'default'`. */
  barStyle: UIBarStyle;
  /** Defaults to `'default'`. */
  searchBarStyle: UISearchBarStyle;
  /** Whether the bar's background is translucent. Defaults to `true`. */
  isTranslucent: boolean;
  /**
   * Defaults to `true`. Writing `false`: the whole search bar stops receiving touches
   * (`isUserInteractionEnabled` becomes `false` with it), and the text field inside is disabled
   * too.
   */
  isEnabled: boolean;

  /** Shows the cancel button. Defaults to `false`. */
  showsCancelButton: boolean;
  /** Shows or hides the cancel button with animation. */
  setShowsCancelButton(showsCancelButton: boolean, options?: { animated?: boolean }): void;
  /** Shows the bookmark button at the right end of the text field. Defaults to `false`. */
  showsBookmarkButton: boolean;
  /** Shows the results list button at the right end of the text field. Defaults to `false`. */
  showsSearchResultsButton: boolean;
  /** Whether the results list button looks selected. Defaults to `false`. */
  isSearchResultsButtonSelected: boolean;

  /**
   * The titles of the scope buttons: the row of segmented buttons below the text field. Defaults
   * to an empty array.
   *
   * What you read is a snapshot. Setting titles does not show them by itself: also set
   * `showsScopeBar = true`, and there must be at least two titles. Writing `null` clears them.
   */
  get scopeButtonTitles(): string[];
  set scopeButtonTitles(value: readonly string[] | null);
  /**
   * Which scope button is selected, counting from 0. Defaults to 0.
   *
   * An out-of-range value is not an error; it is stored and reads back as is. It is -1 after the
   * titles are cleared. Writing it from code does not dispatch `scopechange`.
   */
  selectedScopeButtonIndex: number;
  /**
   * Shows the scope bar. Defaults to `false`. Once shown, the search bar wants to be 111 pt tall.
   */
  showsScopeBar: boolean;
  /** Shows or hides the scope bar with animation. */
  setShowsScopeBar(showsScopeBar: boolean, options?: { animated?: boolean }): void;

  /**
   * The color of the cursor and buttons. Always has a value when read: if never set, it is the
   * color inherited from enclosing views; writing `null` goes back to inheriting.
   */
  get tintColor(): string;
  set tintColor(value: ColorValue | null);
  /** The bar's own background color. Defaults to `null`, which uses the system background. */
  get barTintColor(): string | null;
  set barTintColor(value: ColorValue | null);

  /**
   * A view attached above the keyboard when it comes up. Defaults to `null`. A common choice is a
   * `UIToolbar` with a "Done" button.
   */
  inputAccessoryView: UIView | null;

  /**
   * Event names can only be those in the map: a typo is reported by type checking. The runtime
   * does not reject unknown names; it treats them as custom events (received only when you
   * `dispatchEvent` them yourself).
   */
  addEventListener<K extends keyof UISearchBarEventMap>(
    type: K,
    callback: ((event: UISearchBarEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof UISearchBarEventMap>(
    type: K,
    callback: ((event: UISearchBarEventMap[K]) => void) | null,
  ): void;
}
