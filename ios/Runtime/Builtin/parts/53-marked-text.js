// The range being composed by the input method: markedTextRange on UITextField / UITextView.
// Read-only.
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
(function (ctx) {
  'use strict';

  const { nativeGet, requireNative } = ctx;

  // Native gives { location, length } or null, wrapped into an NSRange like selectedRange.
  // Each class gets its own block with the names as literals: the three-way check recognizes the
  // installation and getter names by their literal text
  const toRange = (range) => (range === null ? null : new NSRange(range.location, range.length));
  Object.defineProperty(UITextField.prototype, 'markedTextRange', {
    configurable: true,
    enumerable: false,
    get() {
      requireNative(this, 'markedTextRange');
      return toRange(nativeGet(this, 'markedTextRange'));
    },
  });
  Object.defineProperty(UITextView.prototype, 'markedTextRange', {
    configurable: true,
    enumerable: false,
    get() {
      requireNative(this, 'markedTextRange');
      return toRange(nativeGet(this, 'markedTextRange'));
    },
  });
})
