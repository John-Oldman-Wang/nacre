// Two views that show "in progress": UIActivityIndicatorView and UIProgressView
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
    nativeCall,
    nativeGet,
    nativeGetOwned,
    nativeSet,
    nativeSetOwned,
    own,
    requireNative,
    toBoolean,
    toNumber,
  } = ctx;

  // Spinner: for when you don't know how much longer it will take. It has only two states, spinning
  // and not spinning.
  //
  // Two measured facts decide how to use it:
  // - A new one is **hidden**: hidesWhenStopped defaults to true and it hasn't started spinning.
  //   Calling startAnimating() shows it by itself, and stopAnimating() hides it
  // - A new one has a 0×0 frame. Its preferred size (intrinsicContentSize) follows the style:
  //   medium 20×20, large 37×37. Positioned with constraints it needs no width or height;
  //   positioned with frame, call sizeToFit()
  defineNativeClass('UIActivityIndicatorView', class UIActivityIndicatorView extends UIView {
    constructor() {
      super();
      constructNative(this, new.target, 'UIActivityIndicatorView', []);
    }

    // 'medium' | 'large'. Changing the style only changes its preferred size; it doesn't touch the
    // frame or the color
    get activityIndicatorViewStyle() {
      requireNative(this, 'activityIndicatorViewStyle');
      return nativeGet(this, 'activityIndicatorViewStyle');
    }
    set activityIndicatorViewStyle(value) {
      requireNative(this, 'activityIndicatorViewStyle');
      nativeSet(this, 'activityIndicatorViewStyle', value);
    }
    // Whether it hides itself when stopped. Takes effect immediately: writing false while not
    // spinning shows it at once
    get hidesWhenStopped() {
      requireNative(this, 'hidesWhenStopped');
      return nativeGet(this, 'hidesWhenStopped');
    }
    set hidesWhenStopped(value) {
      requireNative(this, 'hidesWhenStopped');
      nativeSet(this, 'hidesWhenStopped', toBoolean(value));
    }
    // Reading always gives a value. Writing null goes back to the system default color
    // (secondaryLabel), not "no color": the header marks it null_resettable
    get color() {
      requireNative(this, 'color');
      return colorString(nativeGetOwned(this, 'color'));
    }
    set color(value) {
      requireNative(this, 'color');
      const color = colorArg(value, 'color');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'color', color);
    }
    get isAnimating() {
      requireNative(this, 'isAnimating');
      return nativeGet(this, 'isAnimating');
    }

    startAnimating() {
      nativeCall(this, 'startAnimating', []);
    }
    stopAnimating() {
      nativeCall(this, 'stopAnimating', []);
    }
  });

  // Progress bar: for when you know how much is done. progress is a fraction between 0 and 1.
  //
  // Measured:
  // - The height is fixed by the style (default 4 pt); writing frame only takes the width. To
  //   change the height use a height constraint
  // - Tint and image are either-or: writing an image makes the system clear the tint on the same
  //   side to null; writing a tint clears the image on the same side to null
  defineNativeClass('UIProgressView', class UIProgressView extends UIView {
    constructor() {
      super();
      constructNative(this, new.target, 'UIProgressView', []);
    }

    // 'default' | 'bar'
    get progressViewStyle() {
      requireNative(this, 'progressViewStyle');
      return nativeGet(this, 'progressViewStyle');
    }
    set progressViewStyle(value) {
      requireNative(this, 'progressViewStyle');
      nativeSet(this, 'progressViewStyle', value);
    }
    // Native stores a 32-bit float: write 0.3 and it reads back as Math.fround(0.3).
    // Values outside 0 to 1 don't throw; the system clamps them to the ends (behavior documented in
    // the header)
    get progress() { requireNative(this, 'progress'); return nativeGet(this, 'progress'); }
    set progress(value) {
      requireNative(this, 'progress');
      nativeSet(this, 'progress', toNumber(value, 'progress'));
    }
    // With animation the progress property holds the target value immediately; only the visuals
    // animate
    setProgress(progress, options) {
      const o = options || {};
      nativeCall(this, 'setProgress:animated:',
                 [toNumber(progress, 'progress'), toBoolean(o.animated)]);
    }

    // ---- Tint ----
    // The completed part. null means not set separately, in which case it follows the view's
    // tintColor
    get progressTintColor() {
      requireNative(this, 'progressTintColor');
      return colorString(nativeGetOwned(this, 'progressTintColor'));
    }
    set progressTintColor(value) {
      requireNative(this, 'progressTintColor');
      const color = colorArg(value, 'progressTintColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'progressTintColor', color);
      // A tint was written, so the system cleared the image on the same side; the mirror follows
      if (color !== null) own(this, 'progressImage', null);
    }
    // The part not completed yet
    get trackTintColor() {
      requireNative(this, 'trackTintColor');
      return colorString(nativeGetOwned(this, 'trackTintColor'));
    }
    set trackTintColor(value) {
      requireNative(this, 'trackTintColor');
      const color = colorArg(value, 'trackTintColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'trackTintColor', color);
      if (color !== null) own(this, 'trackImage', null);
    }

    // ---- Images ----
    get progressImage() {
      requireNative(this, 'progressImage');
      return nativeGetOwned(this, 'progressImage');
    }
    set progressImage(value) {
      requireNative(this, 'progressImage');
      nativeSetOwned(this, 'progressImage', value);
      // An image was written, so the system cleared the tint on the same side; the mirror follows
      if (value != null) own(this, 'progressTintColor', null);
    }
    get trackImage() {
      requireNative(this, 'trackImage');
      return nativeGetOwned(this, 'trackImage');
    }
    set trackImage(value) {
      requireNative(this, 'trackImage');
      nativeSetOwned(this, 'trackImage', value);
      if (value != null) own(this, 'trackTintColor', null);
    }
  });
})
