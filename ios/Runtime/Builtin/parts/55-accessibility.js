// Accessibility: the set of properties screen readers need, on UIView. The native side is in
// NacreAccessibility.mm.
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
(function (ctx) {
  'use strict';

  const { describeValue, nativeGet, nativeSet, requireNative, toBoolean, toTextOrNull } = ctx;

  // Each property is written out one by one: check-api.sh recognizes the names JS installs by their
  // literal text
  Object.defineProperty(UIView.prototype, 'isAccessibilityElement', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'isAccessibilityElement'); return nativeGet(this, 'isAccessibilityElement'); },
    set(value) { requireNative(this, 'isAccessibilityElement'); nativeSet(this, 'isAccessibilityElement', toBoolean(value)); },
  });
  Object.defineProperty(UIView.prototype, 'accessibilityLabel', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'accessibilityLabel'); return nativeGet(this, 'accessibilityLabel'); },
    set(value) { requireNative(this, 'accessibilityLabel'); nativeSet(this, 'accessibilityLabel', toTextOrNull(value)); },
  });
  Object.defineProperty(UIView.prototype, 'accessibilityHint', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'accessibilityHint'); return nativeGet(this, 'accessibilityHint'); },
    set(value) { requireNative(this, 'accessibilityHint'); nativeSet(this, 'accessibilityHint', toTextOrNull(value)); },
  });
  Object.defineProperty(UIView.prototype, 'accessibilityValue', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'accessibilityValue'); return nativeGet(this, 'accessibilityValue'); },
    set(value) { requireNative(this, 'accessibilityValue'); nativeSet(this, 'accessibilityValue', toTextOrNull(value)); },
  });
  Object.defineProperty(UIView.prototype, 'accessibilityIdentifier', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'accessibilityIdentifier'); return nativeGet(this, 'accessibilityIdentifier'); },
    set(value) { requireNative(this, 'accessibilityIdentifier'); nativeSet(this, 'accessibilityIdentifier', toTextOrNull(value)); },
  });
  Object.defineProperty(UIView.prototype, 'accessibilityElementsHidden', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'accessibilityElementsHidden'); return nativeGet(this, 'accessibilityElementsHidden'); },
    set(value) { requireNative(this, 'accessibilityElementsHidden'); nativeSet(this, 'accessibilityElementsHidden', toBoolean(value)); },
  });
  Object.defineProperty(UIView.prototype, 'accessibilityViewIsModal', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'accessibilityViewIsModal'); return nativeGet(this, 'accessibilityViewIsModal'); },
    set(value) { requireNative(this, 'accessibilityViewIsModal'); nativeSet(this, 'accessibilityViewIsModal', toBoolean(value)); },
  });
  Object.defineProperty(UIView.prototype, 'shouldGroupAccessibilityChildren', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'shouldGroupAccessibilityChildren'); return nativeGet(this, 'shouldGroupAccessibilityChildren'); },
    set(value) { requireNative(this, 'shouldGroupAccessibilityChildren'); nativeSet(this, 'shouldGroupAccessibilityChildren', toBoolean(value)); },
  });

  // Traits are a bitmask: a set of names. Anything that isn't an array (iterable) is a type error
  // and throws; unknown names are reported by native as a warning, and the whole assignment has no
  // effect
  Object.defineProperty(UIView.prototype, 'accessibilityTraits', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'accessibilityTraits'); return nativeGet(this, 'accessibilityTraits'); },
    set(value) {
      requireNative(this, 'accessibilityTraits');
      if (value === null || typeof value !== 'object' || typeof value[Symbol.iterator] !== 'function') {
        throw new TypeError('accessibilityTraits must be an array of trait names, got ' + describeValue(value));
      }
      nativeSet(this, 'accessibilityTraits', Array.from(value));
    },
  });
})
