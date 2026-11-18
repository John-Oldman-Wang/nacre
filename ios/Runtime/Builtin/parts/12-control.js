// Controls: UIControl / UIButton / UILabel / UITextField / UIImageView
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    SIZE_FIELDS,
    constructNative,
    defineNativeClass,
    kSubscribe,
    nativeCall,
    nativeCallObject,
    nativeClassCall,
    nativeGet,
    nativeGetOwned,
    nativeSet,
    nativeSetOwned,
    own,
    requireNative,
    stateKey,
    stateOption,
    structArg,
    subscribeNative,
    toBoolean,
    toInteger,
    toNumber,
    toSize,
    toText,
    toTextOrNull,
  } = ctx;

  // These are defined in later parts, so forward to them (the original was one big IIFE relying on
  // function hoisting)
  const colorArg = (...a) => ctx.colorArg(...a);
  const colorString = (...a) => ctx.colorString(...a);

  defineNativeClass('UIControl', class UIControl extends UIView {
    constructor() {
      super();
      constructNative(this, new.target, 'UIControl', []);
    }

    // ---- State ----
    // When off it doesn't receive touches, and subclasses also draw it grayed out
    get isEnabled() { requireNative(this, 'isEnabled'); return nativeGet(this, 'isEnabled'); }
    set isEnabled(value) { requireNative(this, 'isEnabled'); nativeSet(this, 'isEnabled', toBoolean(value)); }
    // For the app's own use; UIKit never changes it automatically
    get isSelected() { requireNative(this, 'isSelected'); return nativeGet(this, 'isSelected'); }
    set isSelected(value) { requireNative(this, 'isSelected'); nativeSet(this, 'isSelected', toBoolean(value)); }
    // UIKit sets it automatically when a finger goes down and clears it on lift
    get isHighlighted() {
      requireNative(this, 'isHighlighted');
      return nativeGet(this, 'isHighlighted');
    }
    set isHighlighted(value) {
      requireNative(this, 'isHighlighted');
      nativeSet(this, 'isHighlighted', toBoolean(value));
    }
    // Read-only, composed from the three above. A bitmask, so an array of strings; ['normal'] when
    // none is set
    get state() { requireNative(this, 'state'); return nativeGet(this, 'state'); }
    // Read-only, meaningful only while tracking a touch
    get isTracking() { requireNative(this, 'isTracking'); return nativeGet(this, 'isTracking'); }
    get isTouchInside() {
      requireNative(this, 'isTouchInside');
      return nativeGet(this, 'isTouchInside');
    }

    // ---- Content alignment ----
    get contentHorizontalAlignment() {
      requireNative(this, 'contentHorizontalAlignment');
      return nativeGet(this, 'contentHorizontalAlignment');
    }
    set contentHorizontalAlignment(value) {
      requireNative(this, 'contentHorizontalAlignment');
      nativeSet(this, 'contentHorizontalAlignment', value);
    }
    get contentVerticalAlignment() {
      requireNative(this, 'contentVerticalAlignment');
      return nativeGet(this, 'contentVerticalAlignment');
    }
    set contentVerticalAlignment(value) {
      requireNative(this, 'contentVerticalAlignment');
      nativeSet(this, 'contentVerticalAlignment', value);
    }

    // Triggers them explicitly; several can be triggered at once. Note that dispatchEvent doesn't
    // go this way: that has EventTarget semantics and only dispatches to JS listeners
    sendActionsForControlEvents(types) {
      nativeCall(this, 'sendActionsForControlEvents:', [types]);
    }

    // Lazy subscription: native is told only when a type gets its first listener.
    // touchdraginside fires every frame while the finger moves, so crossing the bridge with nobody
    // listening is wasted work.
    [kSubscribe](type, on) { subscribeNative(this, type, on); }
  });

  // Buttons. Title, colors and images are all set **per state**: the same button can look different
  // in normal / highlighted / disabled.
  defineNativeClass('UIButton', class UIButton extends UIControl {
    constructor() {
      super();
      constructNative(this, new.target, 'UIButton', []);
    }

    // Buttons with a system look come from here; new UIButton() gives custom (draws nothing)
    static buttonWithType(type) {
      return nativeClassCall('UIButton', 'buttonWithType:', [type]);
    }

    get buttonType() { requireNative(this, 'buttonType'); return nativeGet(this, 'buttonType'); }
    // Semantic role; affects the colors the system gives it
    get role() { requireNative(this, 'role'); return nativeGet(this, 'role'); }
    set role(value) { requireNative(this, 'role'); nativeSet(this, 'role', value); }

    // ---- Per-state setters ----
    // forState is an array of states, the same shape as what control.state reads.
    // Usually only ['normal'] is set; states not set fall back to it
    setTitle(title, options) {
      nativeCall(this, 'setTitle:forState:',
                 [toTextOrNull(title), stateOption(options, 'setTitle')]);
    }
    setTitleColor(color, options) {
      const state = stateOption(options, 'setTitleColor');
      const value = colorArg(color, 'setTitleColor');
      if (value === undefined) return;   // invalid, already warned
      nativeCall(this, 'setTitleColor:forState:', [value, state]);
      own(this, stateKey('titleColor', state), value);
    }
    setImage(image, options) {
      const state = stateOption(options, 'setImage');
      nativeCall(this, 'setImage:forState:', [image, state]);
      own(this, stateKey('image', state), image);
    }
    setBackgroundImage(image, options) {
      const state = stateOption(options, 'setBackgroundImage');
      nativeCall(this, 'setBackgroundImage:forState:', [image, state]);
      own(this, stateKey('backgroundImage', state), image);
    }

    // The getters **accept only a single state**; that is UIKit's rule (in the header's words,
    // "these getters only take a single state value")
    titleForState(state) { return nativeCall(this, 'titleForState:', [[state]]); }
    titleColorForState(state) {
      return colorString(own(this, stateKey('titleColor', state),
                             nativeCallObject(this, 'titleColorForState:', [[state]])));
    }
    imageForState(state) {
      return own(this, stateKey('image', state),
                 nativeCallObject(this, 'imageForState:', [[state]]));
    }
    backgroundImageForState(state) {
      return own(this, stateKey('backgroundImage', state),
                 nativeCallObject(this, 'backgroundImageForState:', [[state]]));
    }

    // ---- What is actually used in the current state ----
    get currentTitle() { requireNative(this, 'currentTitle'); return nativeGet(this, 'currentTitle'); }
    get currentTitleColor() {
      return colorString(nativeGetOwned(this, 'currentTitleColor'));
    }
    get currentImage() { return nativeGetOwned(this, 'currentImage'); }
    get currentBackgroundImage() { return nativeGetOwned(this, 'currentBackgroundImage'); }

    // The two subviews that draw the title and the image. Font, number of lines and so on are set
    // through them
    get titleLabel() { return nativeGetOwned(this, 'titleLabel'); }
    get imageView() { return nativeGetOwned(this, 'imageView'); }
  });

  // Text.
  defineNativeClass('UILabel', class UILabel extends UIView {
    constructor() {
      super();
      constructNative(this, new.target, 'UILabel', []);
    }
    get text() { requireNative(this, 'text'); return nativeGet(this, 'text'); }
    set text(value) { requireNative(this, 'text'); nativeSet(this, 'text', toTextOrNull(value)); }
    get font() { requireNative(this, 'font'); return nativeGetOwned(this, 'font'); }
    set font(value) { requireNative(this, 'font'); nativeSetOwned(this, 'font', value); }
    get textColor() {
      requireNative(this, 'textColor');
      return colorString(nativeGetOwned(this, 'textColor'));
    }
    set textColor(value) {
      requireNative(this, 'textColor');
      {
      const color = colorArg(value, 'textColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'textColor', color);
    };
    }
    get textAlignment() {
      requireNative(this, 'textAlignment');
      return nativeGet(this, 'textAlignment');
    }
    set textAlignment(value) {
      requireNative(this, 'textAlignment');
      nativeSet(this, 'textAlignment', value);
    }
    get lineBreakMode() {
      requireNative(this, 'lineBreakMode');
      return nativeGet(this, 'lineBreakMode');
    }
    set lineBreakMode(value) {
      requireNative(this, 'lineBreakMode');
      nativeSet(this, 'lineBreakMode', value);
    }
    get numberOfLines() {
      requireNative(this, 'numberOfLines');
      return nativeGet(this, 'numberOfLines');
    }
    set numberOfLines(value) {
      requireNative(this, 'numberOfLines');
      nativeSet(this, 'numberOfLines', toInteger(value, 'numberOfLines'));
    }
    get adjustsFontSizeToFitWidth() {
      requireNative(this, 'adjustsFontSizeToFitWidth');
      return nativeGet(this, 'adjustsFontSizeToFitWidth');
    }
    set adjustsFontSizeToFitWidth(value) {
      requireNative(this, 'adjustsFontSizeToFitWidth');
      nativeSet(this, 'adjustsFontSizeToFitWidth', toBoolean(value));
    }
    get minimumScaleFactor() {
      requireNative(this, 'minimumScaleFactor');
      return nativeGet(this, 'minimumScaleFactor');
    }
    set minimumScaleFactor(value) {
      requireNative(this, 'minimumScaleFactor');
      nativeSet(this, 'minimumScaleFactor', toNumber(value, 'minimumScaleFactor'));
    }
    get baselineAdjustment() {
      requireNative(this, 'baselineAdjustment');
      return nativeGet(this, 'baselineAdjustment');
    }
    set baselineAdjustment(value) {
      requireNative(this, 'baselineAdjustment');
      nativeSet(this, 'baselineAdjustment', value);
    }
    get isHighlighted() {
      requireNative(this, 'isHighlighted');
      return nativeGet(this, 'isHighlighted');
    }
    set isHighlighted(value) {
      requireNative(this, 'isHighlighted');
      nativeSet(this, 'isHighlighted', toBoolean(value));
    }
    get highlightedTextColor() {
      requireNative(this, 'highlightedTextColor');
      return colorString(nativeGetOwned(this, 'highlightedTextColor'));
    }
    set highlightedTextColor(value) {
      requireNative(this, 'highlightedTextColor');
      {
      const color = colorArg(value, 'highlightedTextColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'highlightedTextColor', color);
    };
    }
    get isEnabled() { requireNative(this, 'isEnabled'); return nativeGet(this, 'isEnabled'); }
    set isEnabled(value) {
      requireNative(this, 'isEnabled');
      nativeSet(this, 'isEnabled', toBoolean(value));
    }
    get shadowColor() {
      requireNative(this, 'shadowColor');
      return colorString(nativeGetOwned(this, 'shadowColor'));
    }
    set shadowColor(value) {
      requireNative(this, 'shadowColor');
      {
      const color = colorArg(value, 'shadowColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'shadowColor', color);
    };
    }
    get shadowOffset() {
      requireNative(this, 'shadowOffset');
      return toSize(nativeGet(this, 'shadowOffset'));
    }
    set shadowOffset(value) {
      requireNative(this, 'shadowOffset');
      nativeSet(this, 'shadowOffset', structArg(value, SIZE_FIELDS, 'shadowOffset'));
    }
    // Multi-line text needs to know the width before it can compute its intrinsic height; this
    // provides it
    get preferredMaxLayoutWidth() {
      requireNative(this, 'preferredMaxLayoutWidth');
      return nativeGet(this, 'preferredMaxLayoutWidth');
    }
    set preferredMaxLayoutWidth(value) {
      requireNative(this, 'preferredMaxLayoutWidth');
      nativeSet(this, 'preferredMaxLayoutWidth', toNumber(value, 'preferredMaxLayoutWidth'));
    }
  });

  // Single-line text field. It **is a UIControl**, so the 16 control events work directly:
  //   focus / input / blur / return
  // "The text changed" needs no new mechanism: listen to input. "The selection changed" is
  // selectionchange; it and the five before… events go through the delegate and are claimed by a
  // registered domain (NacreTextFieldDelegate.mm).
  //
  // Those in UITextFieldDelegate that must **return a BOOL synchronously** (shouldChangeCharacters,
  // shouldReturn…) need a separate mechanism and aren't handled here. The two common needs can be
  // worked around:
  //   input filtering -> listen to input and truncate afterwards
  //   dismiss keyboard on return -> listen to return and call resignFirstResponder() yourself
  defineNativeClass('UITextField', class UITextField extends UIControl {
    constructor() {
      super();
      constructNative(this, new.target, 'UITextField', []);
    }

    get text() { requireNative(this, 'text'); return nativeGet(this, 'text'); }
    set text(value) { requireNative(this, 'text'); nativeSet(this, 'text', toText(value)); }
    get placeholder() { requireNative(this, 'placeholder'); return nativeGet(this, 'placeholder'); }
    set placeholder(value) {
      requireNative(this, 'placeholder');
      nativeSet(this, 'placeholder', toTextOrNull(value));
    }
    /** Currently editing (already the first responder, with the keyboard up) */
    get isEditing() { requireNative(this, 'isEditing'); return nativeGet(this, 'isEditing'); }
    // The next three have the same shape as the members of the same names on UITextView
    // (50-text-view.js)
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

    // ---- Selection ----
    // Same shape as UITextView.selectedRange: reads give an NSRange, writes also accept a plain
    // object with location / length, whose fields are converted to integers (truncated toward
    // zero); negative and out-of-range values are left to native. It can be read and written even
    // when not editing (measured; (0, 0) if never edited).
    //
    // NSRange is defined in the multi-line text part (50-text-view.js), which comes after this
    // part; the accessor only uses it when called, by which time it is on the global object
    get selectedRange() {
      requireNative(this, 'selectedRange');
      const range = nativeGet(this, 'selectedRange');
      return new NSRange(range.location, range.length);
    }
    set selectedRange(value) {
      requireNative(this, 'selectedRange');
      const range = structArg(value, ['location', 'length'], 'selectedRange');
      nativeSet(this, 'selectedRange', {
        location: Math.trunc(range.location) + 0,
        length: Math.trunc(range.length) + 0,
      });
    }

    // ---- What the keyboard looks like ----
    get keyboardType() { requireNative(this, 'keyboardType'); return nativeGet(this, 'keyboardType'); }
    set keyboardType(value) {
      requireNative(this, 'keyboardType');
      nativeSet(this, 'keyboardType', value);
    }
    /** The label printed on the return key */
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
    /** Grays out the return key when there is no content */
    get enablesReturnKeyAutomatically() {
      requireNative(this, 'enablesReturnKeyAutomatically');
      return nativeGet(this, 'enablesReturnKeyAutomatically');
    }
    set enablesReturnKeyAutomatically(value) {
      requireNative(this, 'enablesReturnKeyAutomatically');
      nativeSet(this, 'enablesReturnKeyAutomatically', toBoolean(value));
    }

    // The view attached above the keyboard when it appears, most commonly a toolbar. null if never
    // set. The text field holds it, so it is an ownership edge; the same view can serve several
    // text fields.
    // Changing it while editing takes effect immediately (the native side adds reloadInputViews).
    // Same shape as the properties of the same name on UISearchBar and UITextView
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
    /**
     * What this field contains. Setting 'username' + 'password' enables password AutoFill, and
     * 'oneTimeCode' enables SMS verification code AutoFill. Without them none of these happen.
     */
    get textContentType() {
      requireNative(this, 'textContentType');
      return nativeGet(this, 'textContentType');
    }
    set textContentType(value) {
      requireNative(this, 'textContentType');
      nativeSet(this, 'textContentType', value);
    }
    get clearsOnBeginEditing() {
      requireNative(this, 'clearsOnBeginEditing');
      return nativeGet(this, 'clearsOnBeginEditing');
    }
    set clearsOnBeginEditing(value) {
      requireNative(this, 'clearsOnBeginEditing');
      nativeSet(this, 'clearsOnBeginEditing', toBoolean(value));
    }

    // ---- Appearance ----
    get borderStyle() { requireNative(this, 'borderStyle'); return nativeGet(this, 'borderStyle'); }
    set borderStyle(value) {
      requireNative(this, 'borderStyle');
      nativeSet(this, 'borderStyle', value);
    }
    /** When the clear button on the right appears */
    get clearButtonMode() {
      requireNative(this, 'clearButtonMode');
      return nativeGet(this, 'clearButtonMode');
    }
    set clearButtonMode(value) {
      requireNative(this, 'clearButtonMode');
      nativeSet(this, 'clearButtonMode', value);
    }
    get textAlignment() {
      requireNative(this, 'textAlignment');
      return nativeGet(this, 'textAlignment');
    }
    set textAlignment(value) {
      requireNative(this, 'textAlignment');
      nativeSet(this, 'textAlignment', value);
    }
    get adjustsFontSizeToFitWidth() {
      requireNative(this, 'adjustsFontSizeToFitWidth');
      return nativeGet(this, 'adjustsFontSizeToFitWidth');
    }
    set adjustsFontSizeToFitWidth(value) {
      requireNative(this, 'adjustsFontSizeToFitWidth');
      nativeSet(this, 'adjustsFontSizeToFitWidth', toBoolean(value));
    }
    get minimumFontSize() {
      requireNative(this, 'minimumFontSize');
      return nativeGet(this, 'minimumFontSize');
    }
    set minimumFontSize(value) {
      requireNative(this, 'minimumFontSize');
      nativeSet(this, 'minimumFontSize', toNumber(value, 'minimumFontSize'));
    }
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
  });

  // Putting images on screen.
  //
  // "What if the image is bigger / smaller / a different aspect ratio than the container" is
  // entirely UIView's contentMode, not this class's business; its 13 values already exist.
  // Remember to combine scaleAspectFill with clipsToBounds, otherwise the overflow is drawn outside
  // the container.
  defineNativeClass('UIImageView', class UIImageView extends UIView {
    constructor() {
      super();
      constructNative(this, new.target, 'UIImageView', []);
    }
    get image() { requireNative(this, 'image'); return nativeGetOwned(this, 'image'); }
    set image(value) {
      requireNative(this, 'image');
      nativeSetOwned(this, 'image', value);
    }
    // Shown instead when isHighlighted is true; for the pressed state
    get highlightedImage() {
      requireNative(this, 'highlightedImage');
      return nativeGetOwned(this, 'highlightedImage');
    }
    set highlightedImage(value) {
      requireNative(this, 'highlightedImage');
      nativeSetOwned(this, 'highlightedImage', value);
    }
    get isHighlighted() {
      requireNative(this, 'isHighlighted');
      return nativeGet(this, 'isHighlighted');
    }
    set isHighlighted(value) {
      requireNative(this, 'isHighlighted');
      nativeSet(this, 'isHighlighted', toBoolean(value));
    }
    // Template images (renderingMode alwaysTemplate, the default for SF Symbols) are tinted with
    // this color
    get tintColor() {
      requireNative(this, 'tintColor');
      return colorString(nativeGetOwned(this, 'tintColor'));
    }
    set tintColor(value) {
      requireNative(this, 'tintColor');
      {
      const color = colorArg(value, 'tintColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'tintColor', color);
    };
    }
    // Frame-by-frame animation isn't implemented yet (GIFs must first be split into frames), but
    // this fact is provided already
    get isAnimating() {
      requireNative(this, 'isAnimating');
      return nativeGet(this, 'isAnimating');
    }
  });

  // Colors. Basic colors and semantic colors are both class-level read-only properties in ObjC,
  // exposed under their original names.
  // Semantic colors (systemBackgroundColor, labelColor and so on) are dynamic: they are resolved
  // against the current appearance (dark / light) at draw time, so you can fetch one once and keep
  // using it.
  // Class methods with arguments (colorWithRed:green:blue:alpha:) will be added once the
  // method-name mapping is settled.
  // Scrollable views. UIKit drives the scrolling itself on the main thread; JS only receives
  // notifications.
  //
  // Events carry only type and target; state is read from the object (contentOffset,
  // isDecelerating). Precisely because they carry no data, several scroll events in the same turn
  // can be merged into one without loss, the same approach as CSSOM's "at most one scroll event per
  // frame".

})
