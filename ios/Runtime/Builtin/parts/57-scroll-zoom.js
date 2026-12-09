// Pinch zoom on UIScrollView: which subview zooms.
//
// The system asks on the spot which subview to zoom, with nothing but the scroll view itself, so
// the answer is a property set beforehand: native answers from it without entering JS. The zoom
// view is held weakly natively (it is normally a subview, held by the view tree), so on the JS side
// it is a back edge, like superview, not an ownership edge.
//
// The three zoom events (zoombegin, zoom, zoomend) need nothing here: UIScrollView already passes
// every event name to native, and native claims these three in its own domain.
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const { nativeGetObject, nativeSetObject, requireNative } = ctx;

  Object.defineProperty(UIScrollView.prototype, 'viewForZooming', {
    configurable: true,
    enumerable: false,
    get() { requireNative(this, 'viewForZooming'); return nativeGetObject(this, 'viewForZooming'); },
    set(value) { requireNative(this, 'viewForZooming'); nativeSetObject(this, 'viewForZooming', value); },
  });
});
