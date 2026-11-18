// Blur and glass: UIVisualEffectView and the effects it displays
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
    finalCheck,
    has,
    nativeClassCall,
    nativeClassNames,
    nativeGet,
    nativeGetOwned,
    nativeSet,
    nativeSetOwned,
    own,
    requireNative,
    shellOnly,
    toBoolean,
    toNumber,
  } = ctx;

  // ---- Effects ----
  //
  // An effect is a description of "how to treat what is behind the view"; it displays nothing
  // itself and only becomes visible when given to a UIVisualEffectView.
  //
  // Blur, vibrancy and glass are created by class methods, not `new`: in ObjC their -init is
  // inherited from NSObject and creates an effect that does nothing
  function factoryOnly(newTarget, hint) {
    finalCheck(newTarget);   // report subclassing first if that's what it is
    throw new TypeError(
      'Illegal constructor: ' + (nativeClassNames.get(newTarget) || 'this class') +
      ' is not created with new; use ' + hint);
  }

  // Base class. Not constructible itself, but it must not block constructible subclasses
  // (UIGlassContainerEffect)
  const UIVisualEffect = defineNativeClass('UIVisualEffect',
                                           class UIVisualEffect extends NSObject {
    constructor() { shellOnly(new.target, UIVisualEffect, 'UIVisualEffect'); super(); }
  });

  // Blur: blurs what is behind the view. Immutable; the same object can be used by several views
  defineNativeClass('UIBlurEffect', class UIBlurEffect extends UIVisualEffect {
    constructor() { factoryOnly(new.target, 'UIBlurEffect.effectWithStyle(style)'); }
    static effectWithStyle(style) {
      return nativeClassCall('UIBlurEffect', 'effectWithStyle:', [style]);
    }
  });

  // Vibrancy: lets text and icons placed over a blur show the colors underneath. Built from a blur
  // effect, and used on another effect view laid over that blur (or inside its contentView)
  defineNativeClass('UIVibrancyEffect', class UIVibrancyEffect extends UIVisualEffect {
    constructor() {
      factoryOnly(new.target, 'UIVibrancyEffect.effectForBlurEffect(blurEffect, { style })');
    }
    static effectForBlurEffect(blurEffect, options) {
      const o = options || {};
      if (has(o, 'style')) {
        return nativeClassCall('UIVibrancyEffect', 'effectForBlurEffect:style:',
                               [blurEffect, o.style]);
      }
      return nativeClassCall('UIVibrancyEffect', 'effectForBlurEffect:', [blurEffect]);
    }
  });

  // Glass (iOS 26). Unlike blur and vibrancy it has writable properties, so the effect view stores
  // **a copy taken at assignment**: changing this object after assigning it doesn't change the
  // view; assign it again
  defineNativeClass('UIGlassEffect', class UIGlassEffect extends UIVisualEffect {
    constructor() { factoryOnly(new.target, 'UIGlassEffect.effectWithStyle(style)'); }
    static effectWithStyle(style) {
      return nativeClassCall('UIGlassEffect', 'effectWithStyle:', [style]);
    }
    // Whether the glass reacts when a finger touches it. Defaults to false
    get isInteractive() {
      requireNative(this, 'isInteractive');
      return nativeGet(this, 'isInteractive');
    }
    set isInteractive(value) {
      requireNative(this, 'isInteractive');
      nativeSet(this, 'isInteractive', toBoolean(value));
    }
    // The color to tint the glass. Defaults to null (no tint)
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
  });

  // Glass container (iOS 26): draws the pieces of glass in its contentView as one group, and ones
  // close enough merge together. Like glass, the view stores a copy
  defineNativeClass('UIGlassContainerEffect',
                    class UIGlassContainerEffect extends UIVisualEffect {
    constructor() {
      super();
      constructNative(this, new.target, 'UIGlassContainerEffect', []);
    }
    // How close two pieces of glass must be to start merging, in points. Defaults to 0
    get spacing() { requireNative(this, 'spacing'); return nativeGet(this, 'spacing'); }
    set spacing(value) {
      requireNative(this, 'spacing');
      nativeSet(this, 'spacing', toNumber(value, 'spacing'));
    }
  });

  // ---- Effect view ----
  //
  // The view that displays an effect. **Content isn't added to it directly but to contentView**: a
  // direct addSubview throws (blocked on the native side, see NacreEffects.mm).
  defineNativeClass('UIVisualEffectView', class UIVisualEffectView extends UIView {
    constructor(effect) {
      super();
      constructNative(this, new.target, 'UIVisualEffectView', [effect]);
      own(this, 'effect', effect);
    }
    // Blur and vibrancy read back as the object written. Glass and glass container read back as
    // another copy of the copy in the view, new on every read; the mirror records the most recently
    // read one
    get effect() { requireNative(this, 'effect'); return nativeGetOwned(this, 'effect'); }
    set effect(value) {
      requireNative(this, 'effect');
      nativeSetOwned(this, 'effect', value);
    }
    // Where content goes. Always the same view, unchanged when the effect is changed or cleared
    get contentView() {
      requireNative(this, 'contentView');
      return nativeGetOwned(this, 'contentView');
    }
  });
})
