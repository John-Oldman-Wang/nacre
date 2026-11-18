// Multi-line text input: UITextView, NSTextContainer, and NSRange, the struct for selections
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    INSETS_FIELDS,
    colorArg,
    colorString,
    constructNative,
    define,
    defineNativeClass,
    nativeCall,
    nativeGet,
    nativeGetOwned,
    nativeOnly,
    nativeSet,
    nativeSetOwned,
    requireNative,
    structArg,
    toBoolean,
    toInsets,
    toInteger,
    toNumber,
    toText,
  } = ctx;

  // ---- NSRange ----
  // A range of text: length UTF-16 code units starting at location. The unit is the same as JS
  // string indices, so text.slice(location, location + length) extracts exactly this range; an
  // emoji takes two.
  //
  // Follows the existing struct rules: a JS class whose fields are read-only and throw when written
  // (see 02-struct.js).
  // The helper that defines fields there isn't exported, so a copy of it is written here
  function defineStructFields(target, fields) {
    for (const [name, value] of fields) {
      Object.defineProperty(target, name, {
        enumerable: true,
        get: () => value,
        set() {
          throw new TypeError(
            name + ' is read-only: structs are values, assign a whole new one instead');
        },
      });
    }
    Object.preventExtensions(target);
  }
  // In ObjC both fields are unsigned integers. Missing (undefined) means 0, consistent with the
  // other structs; a given value is converted to an integer (truncated toward zero), and negative
  // numbers have no corresponding value, so they throw
  function count(v, what) {
    const n = v === undefined ? 0 : toInteger(v, what);
    if (n < 0) throw new TypeError(what + ' must be a non-negative integer, got ' + n);
    return n;
  }

  const NSRange = define(globalThis, 'NSRange', class NSRange {
    constructor(location, length) {
      defineStructFields(this, [['location', count(location, 'NSRange location')],
                                ['length', count(length, 'NSRange length')]]);
    }
    toString() { return 'NSRange(' + this.location + ', ' + this.length + ')'; }
  });

  const RANGE_FIELDS = ['location', 'length'];
  const toRange = (o) => (o == null ? null : new NSRange(o.location, o.length));
  // What is written may be an NSRange or a plain object with the same fields. Fields are converted
  // to integers; native rejects negative numbers (its error names which field of which property)
  function rangeArg(value, what) {
    const o = structArg(value, RANGE_FIELDS, what);
    return { location: Math.trunc(o.location) + 0, length: Math.trunc(o.length) + 0 };
  }

  // ---- NSTextContainer ----
  // The area text is laid out in. Every UITextView comes with one, obtained from
  // textView.textContainer; can't be `new`ed.
  defineNativeClass('NSTextContainer', class NSTextContainer extends NSObject {
    constructor() { nativeOnly(new.target); }

    // How much space is left on each side of every line, in points. Defaults to 5: text sits 5 pt
    // further in than the left margin from textContainerInset; set it to 0 to left-align with other
    // views
    get lineFragmentPadding() {
      requireNative(this, 'lineFragmentPadding');
      return nativeGet(this, 'lineFragmentPadding');
    }
    set lineFragmentPadding(value) {
      requireNative(this, 'lineFragmentPadding');
      nativeSet(this, 'lineFragmentPadding', toNumber(value, 'lineFragmentPadding'));
    }
    // The maximum number of lines; 0 means no limit. Lines beyond it aren't shown, but the text
    // itself isn't cut
    get maximumNumberOfLines() {
      requireNative(this, 'maximumNumberOfLines');
      return nativeGet(this, 'maximumNumberOfLines');
    }
    set maximumNumberOfLines(value) {
      requireNative(this, 'maximumNumberOfLines');
      nativeSet(this, 'maximumNumberOfLines', toInteger(value, 'maximumNumberOfLines'));
    }
    // What happens to the line that doesn't fit. Use with maximumNumberOfLines: 'byTruncatingTail'
    // ends the last line with an ellipsis
    get lineBreakMode() {
      requireNative(this, 'lineBreakMode');
      return nativeGet(this, 'lineBreakMode');
    }
    set lineBreakMode(value) {
      requireNative(this, 'lineBreakMode');
      nativeSet(this, 'lineBreakMode', value);
    }
  });

  // ---- UITextView ----
  // Multi-line text input. It **is a UIScrollView**: it scrolls when the content is taller than
  // itself, and the scroll view's properties and eight events are all there. It isn't a UIControl
  // and lacks the 16 control events; it has four events of its own: focus / blur / input /
  // selectionchange.
  //
  // Measured:
  // - Writing text in code doesn't dispatch input; insertText() / deleteBackward() do
  // - isEditable governs whether the user can edit; code can still change it
  // - Turning off isSelectable also turns off isEditable; turning on isEditable also turns on
  //   isSelectable
  // - With isScrollEnabled off it has an intrinsic size, and its height follows the text
  //
  // The UITextViewDelegate methods that must **return a BOOL synchronously** (shouldChangeText,
  // shouldBeginEditing…) aren't implemented. "The selection changed" is only known to a delegate
  // method; the native side adds its own delegate to the slot shared with the scroll events (see
  // NacreTextView.mm), so nothing needs writing here: the subscription hook is inherited from
  // UIScrollView and hands names to native as is.
  defineNativeClass('UITextView', class UITextView extends UIScrollView {
    constructor() {
      super();
      constructNative(this, new.target, 'UITextView', []);
    }

    // ---- Content ----
    get text() { requireNative(this, 'text'); return nativeGet(this, 'text'); }
    set text(value) { requireNative(this, 'text'); nativeSet(this, 'text', toText(value)); }
    get hasText() { requireNative(this, 'hasText'); return nativeGet(this, 'hasText'); }
    // Changes the content the way user typing does: inserts at the cursor, replacing the selected
    // range if there is a selection
    insertText(text) {
      nativeCall(this, 'insertText:', [toText(text)]);
    }
    // Deletes the selection if there is one, otherwise the character before the cursor; does
    // nothing when the cursor is at the start
    deleteBackward() {
      nativeCall(this, 'deleteBackward', []);
    }

    // ---- Appearance ----
    // null if never set, in which case the system default font is used
    get font() { requireNative(this, 'font'); return nativeGetOwned(this, 'font'); }
    set font(value) { requireNative(this, 'font'); nativeSetOwned(this, 'font', value); }
    get textColor() {
      requireNative(this, 'textColor');
      return colorString(nativeGetOwned(this, 'textColor'));
    }
    set textColor(value) {
      requireNative(this, 'textColor');
      const color = colorArg(value, 'textColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'textColor', color);
    }
    get textAlignment() {
      requireNative(this, 'textAlignment');
      return nativeGet(this, 'textAlignment');
    }
    set textAlignment(value) {
      requireNative(this, 'textAlignment');
      nativeSet(this, 'textAlignment', value);
    }
    // The distance from the text to the four edges. Defaults to 8 at top and bottom, 0 at left and
    // right (left and right get another 5 from lineFragmentPadding)
    get textContainerInset() {
      requireNative(this, 'textContainerInset');
      return toInsets(nativeGet(this, 'textContainerInset'));
    }
    set textContainerInset(value) {
      requireNative(this, 'textContainerInset');
      nativeSet(this, 'textContainerInset',
                structArg(value, INSETS_FIELDS, 'textContainerInset'));
    }
    // The text view always holds it, so it is an ownership edge
    get textContainer() { return nativeGetOwned(this, 'textContainer'); }

    // ---- Behavior ----
    get isEditable() { requireNative(this, 'isEditable'); return nativeGet(this, 'isEditable'); }
    set isEditable(value) {
      requireNative(this, 'isEditable');
      nativeSet(this, 'isEditable', toBoolean(value));
    }
    get isSelectable() {
      requireNative(this, 'isSelectable');
      return nativeGet(this, 'isSelectable');
    }
    set isSelectable(value) {
      requireNative(this, 'isSelectable');
      nativeSet(this, 'isSelectable', toBoolean(value));
    }

    // ---- Selection ----
    // A length of 0 is a cursor. Out of range doesn't throw: a position beyond the end stops at the
    // end, an excessive length becomes 0
    get selectedRange() {
      requireNative(this, 'selectedRange');
      return toRange(nativeGet(this, 'selectedRange'));
    }
    set selectedRange(value) {
      requireNative(this, 'selectedRange');
      nativeSet(this, 'selectedRange', rangeArg(value, 'selectedRange'));
    }
    scrollRangeToVisible(range) {
      nativeCall(this, 'scrollRangeToVisible:', [rangeArg(range, 'scrollRangeToVisible')]);
    }

    // ---- What the keyboard looks like ----
    get keyboardType() { requireNative(this, 'keyboardType'); return nativeGet(this, 'keyboardType'); }
    set keyboardType(value) {
      requireNative(this, 'keyboardType');
      nativeSet(this, 'keyboardType', value);
    }
    /**
     * The label printed on the return key. In multi-line input pressing it inserts a line break and
     * doesn't end editing
     */
    get returnKeyType() { requireNative(this, 'returnKeyType'); return nativeGet(this, 'returnKeyType'); }
    set returnKeyType(value) {
      requireNative(this, 'returnKeyType');
      nativeSet(this, 'returnKeyType', value);
    }
    get keyboardAppearance() {
      requireNative(this, 'keyboardAppearance');
      return nativeGet(this, 'keyboardAppearance');
    }
    set keyboardAppearance(value) {
      requireNative(this, 'keyboardAppearance');
      nativeSet(this, 'keyboardAppearance', value);
    }
    get enablesReturnKeyAutomatically() {
      requireNative(this, 'enablesReturnKeyAutomatically');
      return nativeGet(this, 'enablesReturnKeyAutomatically');
    }
    set enablesReturnKeyAutomatically(value) {
      requireNative(this, 'enablesReturnKeyAutomatically');
      nativeSet(this, 'enablesReturnKeyAutomatically', toBoolean(value));
    }
    // Whether dragging dismisses the keyboard is keyboardDismissMode, inherited from UIScrollView
    // (13-scroll.js). Return inserts a line break here, so dismissing the keyboard relies on it

    // The view attached above the keyboard when it appears, most commonly a toolbar. null if never
    // set. The text view holds it, so it is an ownership edge. Changing it while editing takes
    // effect immediately
    get inputAccessoryView() { return nativeGetOwned(this, 'inputAccessoryView'); }
    set inputAccessoryView(value) { nativeSetOwned(this, 'inputAccessoryView', value); }

    // ---- Input behavior ----
    get isSecureTextEntry() {
      requireNative(this, 'isSecureTextEntry');
      return nativeGet(this, 'isSecureTextEntry');
    }
    set isSecureTextEntry(value) {
      requireNative(this, 'isSecureTextEntry');
      nativeSet(this, 'isSecureTextEntry', toBoolean(value));
    }
    get autocapitalizationType() {
      requireNative(this, 'autocapitalizationType');
      return nativeGet(this, 'autocapitalizationType');
    }
    set autocapitalizationType(value) {
      requireNative(this, 'autocapitalizationType');
      nativeSet(this, 'autocapitalizationType', value);
    }
    get autocorrectionType() {
      requireNative(this, 'autocorrectionType');
      return nativeGet(this, 'autocorrectionType');
    }
    set autocorrectionType(value) {
      requireNative(this, 'autocorrectionType');
      nativeSet(this, 'autocorrectionType', value);
    }
    get spellCheckingType() {
      requireNative(this, 'spellCheckingType');
      return nativeGet(this, 'spellCheckingType');
    }
    set spellCheckingType(value) {
      requireNative(this, 'spellCheckingType');
      nativeSet(this, 'spellCheckingType', value);
    }
    get textContentType() {
      requireNative(this, 'textContentType');
      return nativeGet(this, 'textContentType');
    }
    set textContentType(value) {
      requireNative(this, 'textContentType');
      nativeSet(this, 'textContentType', value);
    }
  });
})
