// Multi-line text input: UITextView, its NSTextContainer, and the NSRange struct for selections.
//
// UITextView **is a UIScrollView**, not a UIControl: all the scroll view's properties and events
// are there, but not the 16 control events. Its own events are four: focus / blur / input /
// selectionchange.

/**
 * A range of text: `length` UTF-16 code units starting at `location`.
 *
 * The units are the same as JS string indices, so
 * `text.slice(range.location, range.location + range.length)` extracts exactly this range. An
 * emoji takes two. A `length` of 0 means a cursor.
 *
 * As with other structs, the fields are **read-only** and writing one throws `TypeError`; to
 * change it, assign a whole new one. Both fields are non-negative integers: fractions are
 * truncated toward zero, negatives throw `TypeError`.
 */
declare class NSRange {
  constructor(location: number, length: number);
  readonly location: number;
  readonly length: number;
}

/** Writes also accept a plain object with the same fields; reads always return an `NSRange`. */
type NSRangeLike = NSRange | { location: number; length: number };

/**
 * `UITextView`'s own four events. It also has the scroll view's eight.
 *
 * `selectionchange`: the selection or cursor position changed. Dispatched when the user moves
 * the cursor, drags the selection or types, and when code writes `selectedRange`. The event
 * object does not carry the selection; read `event.target.selectedRange`. The event is
 * dispatched on the next turn, so you read the selection as of that moment.
 */
type UITextViewEventType = 'focus' | 'blur' | 'input' | 'selectionchange';

/**
 * The event object for each event name on a multi-line text view: the scroll view's, plus its own
 * four. The four the system asks on the spot (`beforeinput` and the others) are merged in from
 * text-view-should.d.ts.
 */
interface UITextViewEventMap extends UIScrollViewEventMap {
  'focus': Event;
  'blur': Event;
  'input': Event;
  'selectionchange': Event;
}

/**
 * The area text is laid out in. Cannot be constructed: every `UITextView` has one; get it from
 * `textView.textContainer`.
 */
declare class NSTextContainer extends NSObject {
  private constructor();
  /**
   * How much space is left on each side of every line, in points. Defaults to `5`: text sits 5 pt
   * further in than the left inset given by `textContainerInset`. Set it to `0` to left-align with
   * other views.
   */
  lineFragmentPadding: number;
  /**
   * The maximum number of lines. Defaults to `0`: no limit. Lines beyond it are not shown; `text`
   * itself is not truncated.
   */
  maximumNumberOfLines: number;
  /** What to do when text does not fit. Defaults to `'byWordWrapping'`. */
  lineBreakMode: NSLineBreakMode;
}

/**
 * Multi-line text input.
 *
 * ```js
 * const input = new UITextView();
 * input.font = UIFont.systemFontOfSize(16);
 * input.keyboardDismissMode = 'onDrag';
 * input.addEventListener('input', () => console.log(input.text));
 * ```
 *
 * It is a `UIScrollView`: content taller than the view scrolls, and scroll view members such as
 * `keyboardDismissMode` are all there. Once `isScrollEnabled` is set to `false` it has an
 * intrinsic size: when positioning with constraints, give no height and the height follows the
 * text.
 *
 * Writing `text` from code **does not dispatch** `input`; the user typing, `insertText()` and
 * `deleteBackward()` do.
 */
declare class UITextView extends UIScrollView {
  constructor();

  /**
   * All the text. Writing `null` / `undefined` gives an empty string. After writing, the cursor is
   * at the end.
   */
  text: string;
  /** Whether there is any content. */
  readonly hasText: boolean;
  /**
   * Changes the content the way user typing does: inserts at the cursor, replacing the selection if
   * there is one.
   */
  insertText(text: string): void;
  /**
   * Deletes the selection if there is one; otherwise deletes the one character before the cursor.
   */
  deleteBackward(): void;

  /** `null` if never set, in which case the system default font is used. */
  font: UIFont | null;
  /** Defaults to `'label'`. After writing `null` it reads back as `null`. */
  get textColor(): string | null;
  set textColor(value: ColorValue | null);
  /** Defaults to `'natural'`. */
  textAlignment: NSTextAlignment;
  /**
   * How far the text is from the four edges, in points. Defaults to `8` at top and bottom and `0`
   * left and right.
   */
  get textContainerInset(): UIEdgeInsets;
  set textContainerInset(value: UIEdgeInsetsLike);
  /** The area where text is laid out. The same object on every read. */
  readonly textContainer: NSTextContainer;

  /** Whether the user can edit. Defaults to `true`. Changes from code are not affected by it. */
  isEditable: boolean;
  /**
   * Whether the user can select text. Defaults to `true`. Writing `false` also turns off
   * `isEditable`.
   */
  isSelectable: boolean;

  /**
   * The selected range; a `length` of 0 is a cursor. Out of range does not throw: a location past
   * the end stops at the end, and an excessive length becomes 0.
   */
  get selectedRange(): NSRange;
  set selectedRange(value: NSRangeLike);
  /** Scrolls until this range of text is visible. */
  scrollRangeToVisible(range: NSRangeLike): void;

  keyboardType: UIKeyboardType;
  /**
   * What the Return key shows. In multi-line input it inserts a line break and does not end
   * editing.
   */
  returnKeyType: UIReturnKeyType;
  keyboardAppearance: UIKeyboardAppearance;
  /** The Return key is grayed out when there is no content. */
  enablesReturnKeyAutomatically: boolean;
  /**
   * A view attached above the keyboard when it comes up; most commonly a `UIToolbar`. Defaults to
   * `null`. Reads back the object you wrote. In multi-line input Return inserts a line break, so
   * the "Done" button usually goes here. Replacing it while editing takes effect immediately.
   * Writing a value that is not a view throws `TypeError`.
   */
  inputAccessoryView: UIView | null;

  isSecureTextEntry: boolean;
  autocapitalizationType: UITextAutocapitalizationType;
  autocorrectionType: UITextAutocorrectionType;
  spellCheckingType: UITextSpellCheckingType;
  /** `null` if never configured. */
  textContentType: UITextContentType | null;

  addEventListener<K extends keyof UITextViewEventMap>(
    type: K,
    callback: ((event: UITextViewEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are treated as custom events: `dispatchEvent` is a public API, so JS can dispatch
   * its own events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof UITextViewEventMap>(
    type: K,
    callback: ((event: UITextViewEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}
