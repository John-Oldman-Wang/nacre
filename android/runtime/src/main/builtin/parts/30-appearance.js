// Appearance: View's background, opacity, visibility, elevation and shadow, outline and clipping,
// transforms; the Drawable family (Drawable, ColorDrawable, GradientDrawable, RippleDrawable);
// RenderEffect blur (Android 12 and later; on 11 the class does not exist, and View has no
// setRenderEffect either).
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Colors are written as CSS strings and parsed here (pure text processing); what crosses the bridge
// is an unsigned ARGB integer; reads are normalized to lowercase '#rrggbb' (opaque) or '#rrggbbaa'.
// A wrong property value logs a warning and leaves the value unchanged; wrong method and
// constructor arguments throw TypeError. The parsing functions are put on ctx so later groups can
// use them too.
//
// The native side is AppearanceDomain.kt in android/runtime. Units are pixels; angles are degrees.
(function (ctx) {
  'use strict';

  const {
    EventTarget,
    constructNative,
    defineNativeClass,
    describeValue,
    nativeCall,
    nativeCallObject,
    nativeClassCallValue,
    nativeClassNames,
    nativeGet,
    nativeSet,
    own,
    requireInstance,
    toInteger,
    toText,
  } = ctx;
  // Defined in 10-view.js, attached to the global object
  const { View } = globalThis;

  // ---- Colors ----

  // 0–255 or a percentage → an integer 0–255 (out of range is clamped as in CSS)
  function channel(token) {
    const t = token.trim();
    const n = t.endsWith('%') ? Number(t.slice(0, -1)) * 2.55 : Number(t);
    if (t === '' || !Number.isFinite(n)) return null;
    return Math.round(Math.min(255, Math.max(0, n)));
  }
  // 0–1 or a percentage → an integer 0–255
  function alphaChannel(token) {
    const t = token.trim();
    const n = t.endsWith('%') ? Number(t.slice(0, -1)) / 100 : Number(t);
    if (t === '' || !Number.isFinite(n)) return null;
    return Math.round(Math.min(1, Math.max(0, n)) * 255);
  }
  const argbOf = (a, r, g, b) => ((a << 24) | (r << 16) | (g << 8) | b) >>> 0;

  // CSS color string → ARGB (0–0xFFFFFFFF). null if not recognized. Recognized: #rgb, #rgba,
  // #rrggbb, #rrggbbaa (alpha last, as in CSS, the opposite of Android's Color.parseColor), the
  // comma and space syntaxes of rgb() / rgba(), transparent
  function parseColor(text) {
    const t = String(text).trim();
    if (t.toLowerCase() === 'transparent') return 0;
    if (t[0] === '#') {
      const hex = t.slice(1);
      if (!/^[0-9a-fA-F]+$/.test(hex)) return null;
      const one = (i) => parseInt(hex[i] + hex[i], 16);
      const two = (i) => parseInt(hex.slice(i, i + 2), 16);
      if (hex.length === 3) return argbOf(255, one(0), one(1), one(2));
      if (hex.length === 4) return argbOf(one(3), one(0), one(1), one(2));
      if (hex.length === 6) return argbOf(255, two(0), two(2), two(4));
      if (hex.length === 8) return argbOf(two(6), two(0), two(2), two(4));
      return null;
    }
    const call = /^(rgba?)\s*\((.*)\)$/is.exec(t);
    if (call === null) return null;
    const inner = call[2];
    let tokens;
    if (inner.includes(',')) {
      tokens = inner.split(',');
    } else {
      const bySlash = inner.split('/');
      if (bySlash.length > 2) return null;
      tokens = bySlash[0].trim().split(/\s+/);
      if (bySlash.length === 2) tokens.push(bySlash[1]);
    }
    if (tokens.length !== 3 && tokens.length !== 4) return null;
    const r = channel(tokens[0]);
    const g = channel(tokens[1]);
    const b = channel(tokens[2]);
    const a = tokens.length === 4 ? alphaChannel(tokens[3]) : 255;
    if (r === null || g === null || b === null || a === null) return null;
    return argbOf(a, r, g, b);
  }

  // ARGB → '#rrggbb' (opaque) or '#rrggbbaa'
  function colorText(argb) {
    const v = argb >>> 0;
    const hex = (n) => n.toString(16).padStart(2, '0');
    const a = v >>> 24;
    const rgb = '#' + hex((v >>> 16) & 255) + hex((v >>> 8) & 255) + hex(v & 255);
    return a === 255 ? rgb : rgb + hex(a);
  }

  // Property position: an invalid value logs a warning and returns null (so the caller does not
  // cross the bridge, and the value is unchanged)
  function colorProperty(what, value) {
    const text = toText(value);
    const argb = parseColor(text);
    if (argb === null) {
      console.warn('[Nacre] ' + what + ': ' + JSON.stringify(text) + ' is not a valid color, ignored');
    }
    return argb;
  }
  // Method and constructor arguments: invalid input throws TypeError
  function colorArgument(what, value) {
    const text = toText(value);
    const argb = parseColor(text);
    if (argb === null) throw new TypeError(what + ': ' + JSON.stringify(text) + ' is not a valid color');
    return argb;
  }

  // ---- Argument conversion: per Web IDL ----

  // Number: must be finite after Number()
  function toNumber(v, where) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(where + ': expected a finite number, got ' + describeValue(v));
    return n;
  }
  // Sequence (Web IDL's sequence): must be an iterable object; strings do not count
  function toSequence(v, where) {
    if (v === null || typeof v !== 'object' || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(where + ': expected an array, got ' + describeValue(v));
    }
    return Array.from(v);
  }
  function requireArgs(args, count, what) {
    if (args.length < count) {
      throw new TypeError("Failed to execute '" + what + "': " + count + ' argument' +
                          (count > 1 ? 's' : '') + ' required, but only ' + args.length + ' present.');
    }
  }
  // Nullable Drawable argument
  function drawableOrNull(v, where) {
    return v == null ? null : requireInstance(v, Drawable, where);
  }

  // Adds members to an existing class: accessors { name: [get, set] }, methods { name: fn }. Like
  // class syntax, non-enumerable
  function addAccessors(proto, accessors) {
    for (const [name, [get, set]] of Object.entries(accessors)) {
      Object.defineProperty(proto, name, { get, set, enumerable: false, configurable: true });
    }
  }
  function addMethods(proto, methods) {
    for (const [name, value] of Object.entries(methods)) {
      Object.defineProperty(proto, name, { value, writable: true, enumerable: false, configurable: true });
    }
  }

  // Numeric properties: read from native; converted to a number per Web IDL before writing
  const numberProp = (name) => [
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, toNumber(v, name)); },
  ];
  const integerProp = (name) => [
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, toInteger(v, name)); },
  ];
  const booleanProp = (name) => [
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, Boolean(v)); },
  ];
  // Enum properties: converted to a string as is and handed over; native logs a warning for unknown
  // names
  const enumProp = (name) => [
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, toText(v)); },
  ];
  const colorProp = (name) => [
    function () { return colorText(nativeGet(this, name)); },
    function (v) {
      const argb = colorProperty(name, v);
      if (argb !== null) nativeSet(this, name, argb);
    },
  ];
  const readOnly = (name) => [function () { return nativeGet(this, name); }, undefined];

  // ---- The Drawable family ----

  // The native class nearest to cls on the prototype chain
  function nearestNative(cls) {
    let c = cls;
    while (typeof c === 'function' && !nativeClassNames.has(c)) c = Object.getPrototypeOf(c);
    return c;
  }

  // It is an EventTarget: animated images (the image group's AnimatedImageDrawable) dispatch
  // animationstart / animationend
  class Drawable extends EventTarget {
    constructor() {
      if (nearestNative(new.target) === Drawable) {
        throw new TypeError('Illegal constructor: Drawable is abstract and cannot be constructed; ' +
                            'use ColorDrawable, GradientDrawable or RippleDrawable');
      }
      super();
    }
  }
  addAccessors(Drawable.prototype, {
    // Opacity, 0–255
    alpha: integerProp('alpha'),
    // Intrinsic size, pixels; -1 when there is no intrinsic size
    intrinsicWidth: readOnly('intrinsicWidth'),
    intrinsicHeight: readOnly('intrinsicHeight'),
  });
  defineNativeClass('Drawable', Drawable);

  class ColorDrawable extends Drawable {
    constructor(color) {
      super();
      const args = color === undefined ? [] : [colorArgument("Failed to construct 'ColorDrawable'", color)];
      constructNative(this, new.target, 'ColorDrawable', args);
    }
  }
  addAccessors(ColorDrawable.prototype, { color: colorProp('color') });
  defineNativeClass('ColorDrawable', ColorDrawable);

  class GradientDrawable extends Drawable {
    // new GradientDrawable() or new GradientDrawable(orientation, colors), as Java's two
    // constructors
    constructor(orientation, colors) {
      super();
      let args = [];
      if (arguments.length > 0) {
        requireArgs(arguments, 2, 'GradientDrawable');
        const where = "Failed to construct 'GradientDrawable'";
        args = [toText(orientation), toSequence(colors, where).map((c) => colorArgument(where, c))];
      }
      constructNative(this, new.target, 'GradientDrawable', args);
    }

    // Gradient with positions: offsets are numbers in 0–1, as many as the colors; null means evenly
    // distributed
    setColors(colors, offsets) {
      requireArgs(arguments, 2, 'setColors');
      const c = toSequence(colors, 'setColors').map((v) => colorArgument('setColors', v));
      let o = null;
      if (offsets != null) {
        o = toSequence(offsets, 'setColors').map((v) => toNumber(v, 'setColors'));
        if (o.length !== c.length) {
          throw new RangeError('setColors: ' + c.length + ' colors but ' + o.length + ' offsets');
        }
      }
      nativeCall(this, 'setColors', [c, o]);
    }

    // Gradient center, 0–1, relative to its own size
    setGradientCenter(x, y) {
      requireArgs(arguments, 2, 'setGradientCenter');
      nativeCall(this, 'setGradientCenter', [toNumber(x, 'setGradientCenter'), toNumber(y, 'setGradientCenter')]);
    }

    // Border: setStroke(width, color) or setStroke(width, color, dashWidth, dashGap)
    setStroke(width, color, dashWidth, dashGap) {
      if (arguments.length !== 2 && arguments.length !== 4) {
        throw new TypeError("Failed to execute 'setStroke': expected 2 or 4 arguments, got " + arguments.length);
      }
      const args = [toInteger(width, 'setStroke'), colorArgument('setStroke', color)];
      if (arguments.length === 4) args.push(toNumber(dashWidth, 'setStroke'), toNumber(dashGap, 'setStroke'));
      nativeCall(this, 'setStroke', args);
    }

    // Intrinsic size, pixels
    setSize(width, height) {
      requireArgs(arguments, 2, 'setSize');
      nativeCall(this, 'setSize', [toInteger(width, 'setSize'), toInteger(height, 'setSize')]);
    }
  }
  addAccessors(GradientDrawable.prototype, {
    shape: enumProp('shape'),
    // Solid color; null when a gradient is set
    color: [
      function () {
        const argb = nativeGet(this, 'color');
        return argb === null ? null : colorText(argb);
      },
      colorProp('color')[1],
    ],
    // The gradient's colors; null for a solid color. If one is invalid, the whole write has no
    // effect
    colors: [
      function () {
        const list = nativeGet(this, 'colors');
        return list === null ? null : list.map(colorText);
      },
      function (v) {
        if (v === null) { nativeSet(this, 'colors', null); return; }
        const list = toSequence(v, 'colors');
        const argbs = [];
        for (const c of list) {
          const argb = colorProperty('colors', c);
          if (argb === null) return;
          argbs.push(argb);
        }
        nativeSet(this, 'colors', argbs);
      },
    ],
    gradientType: enumProp('gradientType'),
    orientation: enumProp('orientation'),
    gradientCenterX: readOnly('gradientCenterX'),
    gradientCenterY: readOnly('gradientCenterY'),
    gradientRadius: numberProp('gradientRadius'),
    cornerRadius: numberProp('cornerRadius'),
    // Two radii per corner (horizontal, vertical), clockwise from the top left; null when a single
    // cornerRadius is used
    cornerRadii: [
      function () { return nativeGet(this, 'cornerRadii'); },
      function (v) {
        if (v === null) { nativeSet(this, 'cornerRadii', null); return; }
        const radii = toSequence(v, 'cornerRadii').map((r) => toNumber(r, 'cornerRadii'));
        if (radii.length !== 8) throw new RangeError('cornerRadii: expected 8 values, got ' + radii.length);
        nativeSet(this, 'cornerRadii', radii);
      },
    ],
    innerRadius: integerProp('innerRadius'),
    innerRadiusRatio: numberProp('innerRadiusRatio'),
    thickness: integerProp('thickness'),
    thicknessRatio: numberProp('thicknessRatio'),
    useLevel: booleanProp('useLevel'),
  });
  defineNativeClass('GradientDrawable', GradientDrawable);

  // Press effect. Content and mask can only be given at construction (as in Java's constructor,
  // positionally), and may be null
  class RippleDrawable extends Drawable {
    constructor(color, content, mask) {
      super();
      requireArgs(arguments, 1, 'RippleDrawable');
      const where = "Failed to construct 'RippleDrawable'";
      const c = drawableOrNull(content, where);
      const m = drawableOrNull(mask, where);
      constructNative(this, new.target, 'RippleDrawable', [colorArgument(where, color), c, m]);
      // The ripple holds its content and mask
      own(this, 'content', c);
      own(this, 'mask', m);
    }

    setColor(color) {
      requireArgs(arguments, 1, 'setColor');
      nativeCall(this, 'setColor', [colorArgument('setColor', color)]);
    }
  }
  addAccessors(RippleDrawable.prototype, {
    // Maximum ripple radius, pixels; 'auto' means determined by the view's size
    radius: [
      function () { return nativeGet(this, 'radius'); },
      function (v) { nativeSet(this, 'radius', typeof v === 'string' ? v : toInteger(v, 'radius')); },
    ],
  });
  defineNativeClass('RippleDrawable', RippleDrawable);

  // ---- Added to View ----

  // Background and foreground: the view holds them. Reading records the edge too: the ColorDrawable
  // created by setBackgroundColor exists on the native side first and only gets a wrapper on the
  // first read
  const drawableProp = (name, setter, getter) => [
    function () { return own(this, name, nativeCallObject(this, getter, [])); },
    function (v) {
      const d = drawableOrNull(v, name);
      nativeCall(this, setter, [d]);
      own(this, name, d);
    },
  ];

  addAccessors(View.prototype, {
    background: drawableProp('background', 'setBackground', 'getBackground'),
    foreground: drawableProp('foreground', 'setForeground', 'getForeground'),
    alpha: numberProp('alpha'),
    visibility: enumProp('visibility'),
    elevation: numberProp('elevation'),
    translationZ: numberProp('translationZ'),
    // elevation + translationZ; writing it changes translationZ
    z: numberProp('z'),
    translationX: numberProp('translationX'),
    translationY: numberProp('translationY'),
    scaleX: numberProp('scaleX'),
    scaleY: numberProp('scaleY'),
    rotation: numberProp('rotation'),
    rotationX: numberProp('rotationX'),
    rotationY: numberProp('rotationY'),
    pivotX: numberProp('pivotX'),
    pivotY: numberProp('pivotY'),
    isPivotSet: readOnly('isPivotSet'),
    cameraDistance: numberProp('cameraDistance'),
    outlineProvider: enumProp('outlineProvider'),
    clipToOutline: booleanProp('clipToOutline'),
    outlineAmbientShadowColor: colorProp('outlineAmbientShadowColor'),
    outlineSpotShadowColor: colorProp('outlineSpotShadowColor'),
  });

  addMethods(View.prototype, {
    // Replaces the background with a solid color (the system creates a ColorDrawable)
    setBackgroundColor(color) {
      requireArgs(arguments, 1, 'setBackgroundColor');
      nativeCall(this, 'setBackgroundColor', [colorArgument('setBackgroundColor', color)]);
      own(this, 'background', null);
    },
    resetPivot() {
      nativeCall(this, 'resetPivot', []);
    },
  });

  // ---- RenderEffect: Android 12 and later ----

  if (nativeClassCallValue('@appearance', 'hasRenderEffect', []) === true) {
    const kFactory = Symbol('RenderEffect');

    class RenderEffect {
      constructor(token) {
        if (token !== kFactory) {
          throw new TypeError('Illegal constructor: use RenderEffect.createBlurEffect()');
        }
      }

      // Gaussian blur. The radius is in pixels; edgeTreatment is how pixels outside the edge are
      // sampled, default 'clamp' (as Compose's blur)
      static createBlurEffect(radiusX, radiusY, edgeTreatment = 'clamp') {
        requireArgs(arguments, 2, 'createBlurEffect');
        const args = ['blur', toNumber(radiusX, 'createBlurEffect'), toNumber(radiusY, 'createBlurEffect'),
                      toText(edgeTreatment)];
        const effect = new RenderEffect(kFactory);
        constructNative(effect, RenderEffect, 'RenderEffect', args);
        return effect;
      }
    }
    defineNativeClass('RenderEffect', RenderEffect);

    addMethods(View.prototype, {
      // Adds an effect (blur) to the view; null removes it. Java has only a setter, no getter. The
      // view holds it
      setRenderEffect(effect) {
        requireArgs(arguments, 1, 'setRenderEffect');
        const e = effect == null ? null : requireInstance(effect, RenderEffect, 'setRenderEffect');
        nativeCall(this, 'setRenderEffect', [e]);
        own(this, 'renderEffect', e);
      },
    });
  }

  Object.assign(ctx, {
    Drawable,
    colorArgument,
    colorProperty,
    colorText,
    parseColor,
    toNumber,
  });
})
