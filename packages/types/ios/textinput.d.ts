// Text fields and the keyboard.
//
// UITextField **is a UIControl**, so the 16 control events are available directly: for "the text
// changed", listen for input; no other mechanism is needed.

/** What the keyboard looks like. */
type UIKeyboardType =
  | 'default' | 'asciiCapable' | 'numbersAndPunctuation' | 'url' | 'numberPad'
  | 'phonePad' | 'namePhonePad' | 'emailAddress' | 'decimalPad' | 'twitter'
  | 'webSearch' | 'asciiCapableNumberPad' | 'alphabet';

/** What the Return key shows. */
type UIReturnKeyType =
  | 'default' | 'go' | 'google' | 'join' | 'next' | 'route' | 'search'
  | 'send' | 'yahoo' | 'done' | 'emergencyCall' | 'continue';

type UITextAutocapitalizationType = 'none' | 'words' | 'sentences' | 'allCharacters';
type UITextAutocorrectionType = 'default' | 'no' | 'yes';
type UITextSpellCheckingType = 'default' | 'no' | 'yes';
type UIKeyboardAppearance = 'default' | 'dark' | 'light' | 'alert';
type UITextBorderStyle = 'none' | 'line' | 'bezel' | 'roundedRect';
/** When the clear button appears. */
type UITextFieldViewMode = 'never' | 'whileEditing' | 'unlessEditing' | 'always';

/**
 * What this field holds. It does not affect what the keyboard looks like; instead it lets the
 * system fill it in for the user:
 *
 * - `'username'` + `'password'`: Password AutoFill; accounts from the keychain appear above the
 *   keyboard
 * - `'newPassword'`: a sign-up page; the system generates a strong password and offers to save
 *   it
 * - `'oneTimeCode'`: AutoFill of verification codes from SMS
 * - `'emailAddress'` / `'telephoneNumber'` / `'name'`: suggestions from Contacts
 *
 * Without it, none of this happens and the user has to type everything.
 */
type UITextContentType =
  | 'addressCity'
  | 'addressCityAndState'
  | 'addressState'
  | 'birthdate'
  | 'birthdateDay'
  | 'birthdateMonth'
  | 'birthdateYear'
  | 'cellularEID'
  | 'cellularIMEI'
  /** Requires iOS 27+; rejected with a `TypeError` when assigned on older iOS versions. */
  | 'cellularIMEI1'
  /** Requires iOS 27+; rejected with a `TypeError` when assigned on older iOS versions. */
  | 'cellularIMEI2'
  /** Requires iOS 27+; rejected with a `TypeError` when assigned on older iOS versions. */
  | 'cellularNAL'
  | 'countryName'
  | 'creditCardExpiration'
  | 'creditCardExpirationMonth'
  | 'creditCardExpirationYear'
  | 'creditCardFamilyName'
  | 'creditCardGivenName'
  | 'creditCardMiddleName'
  | 'creditCardName'
  | 'creditCardNumber'
  | 'creditCardSecurityCode'
  | 'creditCardType'
  | 'dateTime'
  | 'emailAddress'
  | 'familyName'
  | 'flightNumber'
  | 'fullStreetAddress'
  | 'givenName'
  | 'jobTitle'
  | 'location'
  | 'middleName'
  | 'name'
  | 'namePrefix'
  | 'nameSuffix'
  | 'newPassword'
  | 'nickname'
  | 'oneTimeCode'
  | 'organizationName'
  | 'password'
  | 'postalCode'
  | 'shipmentTrackingNumber'
  | 'streetAddressLine1'
  | 'streetAddressLine2'
  | 'sublocality'
  | 'telephoneNumber'
  | 'url'
  | 'username';

/**
 * A single-line text field.
 *
 * It is a `UIControl`, so [those 16 events](ui-control.md) are available directly:
 * `focus` / `input` / `blur` / `return`.
 */
/**
 * The five events on a text field where "the system asks whether to". They are **cancelable**
 * and dispatched synchronously: the system decides whether to proceed only after the listeners
 * have run. Calling `preventDefault()` in a listener means "no".
 *
 * | Event | The system is asking | Effect of canceling |
 * | --- | --- | --- |
 * | `beforefocus` | Whether to start editing | No editing; `becomeFirstResponder()` returns `false` |
 * | `beforeblur` | Whether to end editing | Focus stays; `resignFirstResponder()` returns `false` |
 * | `beforeinput` | Whether to allow this change | Text unchanged. Event object: `UITextBeforeInputEvent` |
 * | `beforeclear` | The clear button was tapped; whether to clear | Not cleared |
 * | `beforereturn` | Return was pressed; whether to handle it as usual | This Return is ignored |
 */
type UITextFieldShouldEventType =
  | 'beforefocus'
  | 'beforeblur'
  | 'beforeinput'
  | 'beforeclear'
  | 'beforereturn';

/**
 * The selection or cursor position changed. Dispatched when the user moves the cursor, drags the
 * selection or types, and when code writes `selectedRange`. The event object does not carry the
 * selection; read `event.target.selectedRange`. The event is dispatched on the next turn, so you
 * read the selection as of that moment. Not cancelable.
 */
type UITextFieldSelectionEventType = 'selectionchange';

/**
 * The event object for `beforeinput` on single-line and multi-line text inputs: which range this
 * change intends to replace, and with what.
 */
declare class UITextBeforeInputEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UITextBeforeInputEvent, 'range' | 'replacementString'>>);
  /**
   * The range to be replaced, in UTF-16 code units, matching JS string indices.
   * When inserting, `length` is 0; when deleting, it is the length deleted.
   */
  readonly range: NSRange;
  /** The text to put in. An empty string when deleting; the whole pasted content when pasting. */
  readonly replacementString: string;
}

/**
 * The event object for each event name on a single-line text field: the control's, plus the five
 * cancelable `before…` events (see `UITextFieldShouldEventType`) and `selectionchange` for
 * selection changes.
 */
interface UITextFieldEventMap extends UIControlEventMap {
  'beforefocus': Event;
  'beforeblur': Event;
  'beforeinput': UITextBeforeInputEvent;
  'beforeclear': Event;
  'beforereturn': Event;
  'selectionchange': Event;
}

declare class UITextField extends UIControl {
  constructor();

  addEventListener<K extends keyof UITextFieldEventMap>(
    type: K,
    callback: ((event: UITextFieldEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof UITextFieldEventMap>(
    type: K,
    callback: ((event: UITextFieldEventMap[K]) => void) | null,
  ): void;

  text: string;
  placeholder: string | null;
  /** Editing in progress (it is already the first responder and the keyboard is up). */
  readonly isEditing: boolean;
  /** Whether there is any content. */
  readonly hasText: boolean;
  /**
   * Changes the content the way user typing does: inserts at the cursor (`selectedRange`),
   * replacing the selection if there is one. Unlike writing `text`, it dispatches `input`.
   */
  insertText(text: string): void;
  /**
   * Deletes the selection if there is one; otherwise deletes the one character before the cursor.
   * Does nothing when the cursor is at the start.
   */
  deleteBackward(): void;

  /**
   * The selected range, in UTF-16 code units, matching JS string indices; a `length` of 0 is a
   * cursor. The same shape as `UITextView.selectedRange`.
   *
   * It can be read and written even when not editing; a field that has never been edited reads
   * `(0, 0)`. Out of range does not throw: a location past the end stops at the end, and an
   * excessive length becomes 0.
   */
  get selectedRange(): NSRange;
  set selectedRange(value: NSRangeLike);

  keyboardType: UIKeyboardType;
  returnKeyType: UIReturnKeyType;
  keyboardAppearance: UIKeyboardAppearance;
  /** The Return key is grayed out when there is no content. */
  enablesReturnKeyAutomatically: boolean;
  /**
   * A view attached above the keyboard when it comes up; most commonly a `UIToolbar`. Defaults to
   * `null`. Reads back the object you wrote. The same view can be given to several fields;
   * replacing it while editing takes effect immediately. Writing a value that is not a view
   * throws `TypeError`.
   */
  inputAccessoryView: UIView | null;

  isSecureTextEntry: boolean;
  autocapitalizationType: UITextAutocapitalizationType;
  autocorrectionType: UITextAutocorrectionType;
  spellCheckingType: UITextSpellCheckingType;
  /** `null` if never configured. */
  textContentType: UITextContentType | null;
  clearsOnBeginEditing: boolean;

  borderStyle: UITextBorderStyle;
  clearButtonMode: UITextFieldViewMode;
  textAlignment: NSTextAlignment;
  adjustsFontSizeToFitWidth: boolean;
  minimumFontSize: number;
  font: UIFont;
  get textColor(): string;
  set textColor(value: ColorValue | null);
}

/**
 * ObjC has this layer, but its set of methods for "automatically activating and deactivating
 * constraints by distance from the edges" is not done yet.
 */
declare class UITrackingLayoutGuide extends UILayoutGuide {
  /**
   * protected rather than private: it cannot be constructed itself, but UIKeyboardLayoutGuide must
   * inherit from it.
   */
  protected constructor();
}

/**
 * Keyboard avoidance. **When the keyboard is down it sits on the bottom edge of the safe area;
 * when the keyboard is up it sits on the keyboard's top edge**, so a single constraint covers
 * both states:
 *
 * ```js
 * field.bottomAnchor
 *   .constraintEqualToAnchor(view.keyboardLayoutGuide.topAnchor, { constant: -16 })
 *   .isActive = true;
 * ```
 */
declare class UIKeyboardLayoutGuide extends UITrackingLayoutGuide {
  private constructor();
  /** Also follows the floating / split keyboard on iPad. Defaults to `false`. */
  followsUndockedKeyboard: boolean;
  /**
   * When swiping down to dismiss the keyboard, how far ahead the dismissal starts. Defaults to `0`.
   */
  keyboardDismissPadding: number;
}
