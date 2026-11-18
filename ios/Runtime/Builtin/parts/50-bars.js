// Two bar-shaped views: UIToolbar (toolbar) and UISearchBar (search bar)
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    colorArg,
    colorString,
    constructNative,
    defineNativeClass,
    kSubscribe,
    nativeCall,
    nativeGet,
    nativeGetObjectArray,
    nativeGetOwned,
    nativeSet,
    nativeSetObjectArray,
    nativeSetOwned,
    ownAll,
    requireNative,
    subscribeNative,
    toBoolean,
    toInteger,
    toText,
    toTextOrNull,
  } = ctx;

  // An argument that is "a group of things": an array, or any iterable. null and undefined mean
  // "none" and give an empty array. Per Web IDL's sequence, numbers and strings aren't groups of
  // things: 'All' is not split into ['A', 'l', 'l']
  function listArg(value, what, of) {
    if (value == null) return [];
    if (typeof value !== 'object' || typeof value[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ' needs an array of ' + of + ' or null');
    }
    return Array.from(value);
  }

  // Toolbar: a horizontal strip with UIBarButtonItems laid out from left to right.
  //
  // Measured:
  // - A new one has a 0×0 frame. Its preferred height in an app is 48 (intrinsicContentSize; a
  //   command-line probe without UIApplication measured 44), and it has no opinion on width:
  //   positioned with constraints, give only left and right and no height; positioned with frame,
  //   call sizeToFit()
  // - Spacing between items comes from UIBarButtonItem.flexibleSpace() / fixedSpace(), not from
  //   toolbar properties
  defineNativeClass('UIToolbar', class UIToolbar extends UIView {
    constructor() {
      super();
      constructNative(this, new.target, 'UIToolbar', []);
    }

    // The items on the toolbar, left to right. Reading gives a snapshot, and changing it doesn't
    // affect the toolbar; to change them, assign the whole list again. The toolbar holds its items,
    // so the ownership edges are rebuilt here from the native truth
    get items() {
      return ownAll(this, 'items', nativeGetObjectArray(this, 'items'));
    }
    set items(value) {
      nativeSetObjectArray(this, 'items', listArg(value, 'items', 'UIBarButtonItem'));
      ownAll(this, 'items', nativeGetObjectArray(this, 'items'));
    }
    // Swaps in a new set of items with animation: new ones fade in, removed ones fade out, the
    // remaining ones move to their new positions.
    // The items property is new immediately; only the visuals animate
    setItems(items, options) {
      const o = options || {};
      nativeCall(this, 'setItems:animated:',
                 [toBoolean(o.animated), ...listArg(items, 'setItems', 'UIBarButtonItem')]);
      ownAll(this, 'items', nativeGetObjectArray(this, 'items'));
    }

    // 'default' | 'black'
    get barStyle() { requireNative(this, 'barStyle'); return nativeGet(this, 'barStyle'); }
    set barStyle(value) { requireNative(this, 'barStyle'); nativeSet(this, 'barStyle', value); }
    get isTranslucent() {
      requireNative(this, 'isTranslucent');
      return nativeGet(this, 'isTranslucent');
    }
    set isTranslucent(value) {
      requireNative(this, 'isTranslucent');
      nativeSet(this, 'isTranslucent', toBoolean(value));
    }

    // ---- Colors ----
    // The color of the items. Reading always gives a value; writing null goes back to the inherited
    // color, not "no color": the header marks it null_resettable
    get tintColor() {
      requireNative(this, 'tintColor');
      return colorString(nativeGetOwned(this, 'tintColor'));
    }
    set tintColor(value) {
      requireNative(this, 'tintColor');
      const color = colorArg(value, 'tintColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'tintColor', color);
    }
    // The bar's own background color. null means not set
    get barTintColor() {
      requireNative(this, 'barTintColor');
      return colorString(nativeGetOwned(this, 'barTintColor'));
    }
    set barTintColor(value) {
      requireNative(this, 'barTintColor');
      const color = colorArg(value, 'barTintColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'barTintColor', color);
    }
  });

  // Search bar: a text field with a magnifying-glass icon, plus an optional cancel button, bookmark
  // button and a row of scope buttons.
  //
  // It **isn't a control**: text changes, tapping search and so on come from its delegate, as eight
  // events here (see NacreBars.mm). The delegate methods that must return a BOOL synchronously (may
  // editing begin, may the text change) need a synchronous callback and aren't wired up.
  //
  // Measured:
  // - A new one has a 0×0 frame, and its preferred height is 64; 98 with a prompt, 111 when the
  //   scope bar is shown (with two or more scope buttons)
  // - Changing text or selectedScopeButtonIndex in code dispatches no events
  // - Whether the keyboard is dismissed after tapping "Search" on the keyboard or the cancel button
  //   hasn't been measured (it needs real touches). To dismiss it, call resignFirstResponder()
  //   yourself in the event
  defineNativeClass('UISearchBar', class UISearchBar extends UIView {
    constructor() {
      super();
      constructNative(this, new.target, 'UISearchBar', []);
    }

    // Every event name is handed to native to recognize: unrecognized ones throw instead of being
    // treated as JS-only events
    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    // ---- Text ----
    // The empty string when nothing has been typed, not null
    get text() { requireNative(this, 'text'); return nativeGet(this, 'text'); }
    set text(value) { requireNative(this, 'text'); nativeSet(this, 'text', toText(value)); }
    // The gray text shown when there is no content. null and the empty string both mean "none", and
    // UIKit treats them as the same value: when there is already none, writing the other one
    // changes nothing (measured, the same as UITextField)
    get placeholder() { requireNative(this, 'placeholder'); return nativeGet(this, 'placeholder'); }
    set placeholder(value) {
      requireNative(this, 'placeholder');
      nativeSet(this, 'placeholder', toTextOrNull(value));
    }
    // A line of explanation above the text field. A search bar with one is taller
    get prompt() { requireNative(this, 'prompt'); return nativeGet(this, 'prompt'); }
    set prompt(value) { requireNative(this, 'prompt'); nativeSet(this, 'prompt', toTextOrNull(value)); }
    // The text field inside the search bar. The search bar holds it, so reads always give the same
    // wrapper.
    // The search bar has its own keyboard settings too (the "Keyboard" group below); they are the
    // same settings as on this field
    get searchTextField() { return nativeGetOwned(this, 'searchTextField'); }

    // ---- Keyboard ----
    // The same set of nine properties as on UITextView, with the same names, values and behavior on
    // bad values.
    // Enum values are handed to native as is: unrecognized ones print a warning and the value stays
    // unchanged.
    // They are the same settings as the properties of the same names on searchTextField; whichever
    // side is written, the other reads it.
    //
    // Three defaults differ from a newly created text field: returnKeyType is 'search',
    // enablesReturnKeyAutomatically is true, autocorrectionType is 'no'
    get keyboardType() { requireNative(this, 'keyboardType'); return nativeGet(this, 'keyboardType'); }
    set keyboardType(value) {
      requireNative(this, 'keyboardType');
      nativeSet(this, 'keyboardType', value);
    }
    get returnKeyType() { requireNative(this, 'returnKeyType'); return nativeGet(this, 'returnKeyType'); }
    set returnKeyType(value) {
      requireNative(this, 'returnKeyType');
      nativeSet(this, 'returnKeyType', value);
    }
    // 'alert' is an alias of 'dark': both can be written, and reads give 'dark'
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
    // null if never set; writing null clears it
    get textContentType() {
      requireNative(this, 'textContentType');
      return nativeGet(this, 'textContentType');
    }
    set textContentType(value) {
      requireNative(this, 'textContentType');
      nativeSet(this, 'textContentType', value);
    }

    // ---- Style ----
    // 'default' | 'black'
    get barStyle() { requireNative(this, 'barStyle'); return nativeGet(this, 'barStyle'); }
    set barStyle(value) { requireNative(this, 'barStyle'); nativeSet(this, 'barStyle', value); }
    // 'default' | 'prominent' | 'minimal'
    get searchBarStyle() {
      requireNative(this, 'searchBarStyle');
      return nativeGet(this, 'searchBarStyle');
    }
    set searchBarStyle(value) {
      requireNative(this, 'searchBarStyle');
      nativeSet(this, 'searchBarStyle', value);
    }
    get isTranslucent() {
      requireNative(this, 'isTranslucent');
      return nativeGet(this, 'isTranslucent');
    }
    set isTranslucent(value) {
      requireNative(this, 'isTranslucent');
      nativeSet(this, 'isTranslucent', toBoolean(value));
    }
    // false: the whole search bar ignores touches, and the text field inside is disabled with it
    get isEnabled() { requireNative(this, 'isEnabled'); return nativeGet(this, 'isEnabled'); }
    set isEnabled(value) {
      requireNative(this, 'isEnabled');
      nativeSet(this, 'isEnabled', toBoolean(value));
    }

    // ---- Buttons ----
    get showsCancelButton() {
      requireNative(this, 'showsCancelButton');
      return nativeGet(this, 'showsCancelButton');
    }
    set showsCancelButton(value) {
      requireNative(this, 'showsCancelButton');
      nativeSet(this, 'showsCancelButton', toBoolean(value));
    }
    setShowsCancelButton(showsCancelButton, options) {
      const o = options || {};
      nativeCall(this, 'setShowsCancelButton:animated:',
                 [toBoolean(showsCancelButton), toBoolean(o.animated)]);
    }
    get showsBookmarkButton() {
      requireNative(this, 'showsBookmarkButton');
      return nativeGet(this, 'showsBookmarkButton');
    }
    set showsBookmarkButton(value) {
      requireNative(this, 'showsBookmarkButton');
      nativeSet(this, 'showsBookmarkButton', toBoolean(value));
    }
    get showsSearchResultsButton() {
      requireNative(this, 'showsSearchResultsButton');
      return nativeGet(this, 'showsSearchResultsButton');
    }
    set showsSearchResultsButton(value) {
      requireNative(this, 'showsSearchResultsButton');
      nativeSet(this, 'showsSearchResultsButton', toBoolean(value));
    }
    get isSearchResultsButtonSelected() {
      requireNative(this, 'isSearchResultsButtonSelected');
      return nativeGet(this, 'isSearchResultsButtonSelected');
    }
    set isSearchResultsButtonSelected(value) {
      requireNative(this, 'isSearchResultsButtonSelected');
      nativeSet(this, 'isSearchResultsButtonSelected', toBoolean(value));
    }

    // ---- Scope buttons ----
    // A row of segmented buttons under the text field, for switching between several search scopes.
    // Reading gives a snapshot; an empty array if never set. Writing titles doesn't make them show
    // by themselves; showsScopeBar = true is also needed
    get scopeButtonTitles() {
      requireNative(this, 'scopeButtonTitles');
      return nativeGet(this, 'scopeButtonTitles');
    }
    set scopeButtonTitles(value) {
      requireNative(this, 'scopeButtonTitles');
      nativeSet(this, 'scopeButtonTitles',
                listArg(value, 'scopeButtonTitles', 'strings').map(toText));
    }
    // UIKit stores out-of-range values as given, and reads give them back
    get selectedScopeButtonIndex() {
      requireNative(this, 'selectedScopeButtonIndex');
      return nativeGet(this, 'selectedScopeButtonIndex');
    }
    set selectedScopeButtonIndex(value) {
      requireNative(this, 'selectedScopeButtonIndex');
      nativeSet(this, 'selectedScopeButtonIndex', toInteger(value, 'selectedScopeButtonIndex'));
    }
    get showsScopeBar() {
      requireNative(this, 'showsScopeBar');
      return nativeGet(this, 'showsScopeBar');
    }
    set showsScopeBar(value) {
      requireNative(this, 'showsScopeBar');
      nativeSet(this, 'showsScopeBar', toBoolean(value));
    }
    setShowsScopeBar(showsScopeBar, options) {
      const o = options || {};
      nativeCall(this, 'setShowsScopeBar:animated:',
                 [toBoolean(showsScopeBar), toBoolean(o.animated)]);
    }

    // ---- Colors ----
    // The color of the cursor and buttons. Reading always gives a value; writing null goes back to
    // the inherited color
    get tintColor() {
      requireNative(this, 'tintColor');
      return colorString(nativeGetOwned(this, 'tintColor'));
    }
    set tintColor(value) {
      requireNative(this, 'tintColor');
      const color = colorArg(value, 'tintColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'tintColor', color);
    }
    // The bar's own background color. null means not set
    get barTintColor() {
      requireNative(this, 'barTintColor');
      return colorString(nativeGetOwned(this, 'barTintColor'));
    }
    set barTintColor(value) {
      requireNative(this, 'barTintColor');
      const color = colorArg(value, 'barTintColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'barTintColor', color);
    }

    // ---- Above the keyboard ----
    // The view attached above the keyboard when it appears, most commonly a toolbar.
    // The search bar holds it
    get inputAccessoryView() { return nativeGetOwned(this, 'inputAccessoryView'); }
    set inputAccessoryView(value) { nativeSetOwned(this, 'inputAccessoryView', value); }
  });
})
