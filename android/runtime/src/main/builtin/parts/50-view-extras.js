// More on View, ImageView, Drawable and Typeface: layout and text direction (right to left),
// filtering touches when another window covers the view, marking content sensitive (Android 15 and
// later), letting a disabled view still be clicked (Android 12 and later), keeping the system's
// back gesture off parts of a view, clipping a view's drawing to a rectangle, playing the system's
// sound effects; ImageView's baseline; Drawable's color filter; auto-mirroring on BitmapDrawable,
// RippleDrawable and AnimatedImageDrawable; BitmapDrawable's gravity and anti-aliasing;
// RippleDrawable's effect color (Android 12 and later); Typeface.createFromFile. The native side is
// ViewExtrasDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Members are added to the existing classes (10-view.js, 30-appearance.js,
// 32-text.js, 34-image.js) without changing those files.
//
// Following the general rules for binding classes: everything here except playSoundEffect() and
// createFromFile() is state (JS is the source of truth, read back as written, writable while free,
// set on the native side once attached or once the Drawable is used on an attached view). A
// misspelled enum name logs a warning and leaves the value unchanged; a wrong type throws TypeError;
// a negative size throws RangeError. Rectangles are { x, y, width, height } in dp, relative to the
// view's top left corner, read back frozen. Members that only exist from a later Android are
// missing on older systems. AnimatedImageDrawable has only its one decoded native object, so its
// isAutoMirrored reads and writes that object directly, like its other members.
(function (ctx) {
  'use strict';

  const {
    Drawable,
    IGNORE,
    colorState,
    define,
    defineModelState,
    defineViewState,
    describeValue,
    enumArgument,
    enumNames,
    enumProperty,
    nativeCall,
    nativeClassCallObject,
    nativeClassCallValue,
    nativeGet,
    nativeSet,
    parseColor,
    px,
    requireAttached,
    toNumber,
    toText,
  } = ctx;
  const { View, ImageView, BitmapDrawable, RippleDrawable, AnimatedImageDrawable, Typeface } = globalThis;

  const hasSdk = (level) => nativeClassCallValue('@build', 'hasSdk', [level]) === true;
  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const set = (name) => (standIn, value) => nativeSet(standIn, name, value);
  function ignored(message) {
    console.warn('[Nacre] ' + message + ', ignored');
    return IGNORE;
  }

  function requireArgs(args, n, what, cls) {
    if (args.length < n) {
      throw new TypeError("Failed to execute '" + what + "' on '" + cls + "': " + n + ' argument' +
                          (n === 1 ? '' : 's') + ' required, but only ' + args.length + ' present.');
    }
  }

  function enumState(Cls, name, order, initial) {
    defineViewState(Cls, name, {
      order,
      initial,
      convert: (v, what) => enumProperty(name, v, what),
      apply: set(name),
    });
  }
  function boolState(Cls, name, order, initial) {
    defineViewState(Cls, name, { order, initial, convert: (v) => Boolean(v), apply: set(name) });
  }

  // A rectangle { x, y, width, height } in dp: all four required; x and y may be negative, width and
  // height may not. Returned frozen
  const rectKeys = ['x', 'y', 'width', 'height'];
  function toRect(v, what) {
    if (!isObject(v)) throw new TypeError(what + ': expected an object { x, y, width, height }, got ' + describeValue(v));
    const r = {};
    for (const key of rectKeys) {
      if (v[key] === undefined) throw new TypeError(what + ': ' + key + ' is required');
      r[key] = toNumber(v[key], what + '.' + key);
    }
    if (r.width < 0) throw new RangeError(what + ': width ' + r.width + ' is negative');
    if (r.height < 0) throw new RangeError(what + ': height ' + r.height + ' is negative');
    return Object.freeze(r);
  }
  // Native takes pixel edges [left, top, right, bottom]
  const edges = (page, r) => [px(page, r.x), px(page, r.y), px(page, r.x + r.width), px(page, r.y + r.height)];

  // ---- Direction ----

  // Which way the view lays out: 'ltr', 'rtl', 'inherit' (the parent's), 'locale' (the language's).
  // A horizontal LinearLayout puts its first child on the right under rtl; 'start' and 'end' follow
  // it
  enumState(View, 'layoutDirection', 1000, 'inherit');
  // Which way text runs: 'inherit', 'firstStrong' (the first letter with a direction decides),
  // 'anyRtl', 'ltr', 'rtl', 'locale', 'firstStrongLtr', 'firstStrongRtl'
  enumState(View, 'textDirection', 1001, 'inherit');

  // ---- Touches under overlays, sensitive content, clicking while disabled ----

  // Drops touches while another window (a floating window from another App, a toast…) covers the
  // view, so the user cannot be tricked into tapping something they cannot see
  boolState(View, 'filterTouchesWhenObscured', 1002, false);
  if (hasSdk(35)) {
    // 'auto', 'sensitive' (hidden while the screen is shared or recorded), 'notSensitive'
    enumState(View, 'contentSensitivity', 1003, 'auto');
  }
  if (hasSdk(31)) {
    // A view with isEnabled = false still gets click and longclick
    boolState(View, 'allowClickWhenDisabled', 1004, false);
  }

  // ---- Keeping the back gesture off parts of the view ----

  // Where swiping in from the screen's left or right edge goes to the view instead of the system's
  // back gesture: an array of rectangles in the view, read back frozen. The system honors at most
  // 200 dp of height per edge
  defineViewState(View, 'systemGestureExclusionRects', {
    order: 1005,
    initial: Object.freeze([]),
    units: 'dp',
    convert: (v, what) => {
      if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') {
        throw new TypeError(what + ': expected an array of { x, y, width, height }, got ' + describeValue(v));
      }
      return Object.freeze(Array.from(v, (r, i) => toRect(r, what + '[' + i + ']')));
    },
    apply: (standIn, value, page) => nativeSet(standIn, 'systemGestureExclusionRects',
                                               value.flatMap((r) => edges(page, r))),
  });

  // ---- Clipping ----

  // Only draws what is inside this rectangle (the view's own content and its children); null draws
  // everything
  defineViewState(View, 'clipBounds', {
    order: 1006,
    initial: null,
    units: 'dp',
    convert: (v, what) => (v == null ? null : toRect(v, what)),
    apply: (standIn, value, page) => nativeSet(standIn, 'clipBounds', value === null ? null : edges(page, value)),
  });

  // ---- Sound effects ----

  // Plays one of the system's sound effects: 'click', 'navigationLeft', 'navigationUp',
  // 'navigationRight', 'navigationDown'; from Android 12 also 'navigationRepeatLeft' and the other
  // three repeats. Silent when isSoundEffectsEnabled is off or the user turned off touch sounds.
  // Arguments are checked first, then whether the view is attached
  define(View.prototype, 'playSoundEffect', function playSoundEffect(soundConstant) {
    requireArgs(arguments, 1, 'playSoundEffect', 'View');
    const name = enumArgument('soundEffect', soundConstant, 'playSoundEffect');
    nativeCall(requireAttached(this, 'playSoundEffect'), 'playSoundEffect', [name]);
  });

  // ---- ImageView's baseline ----

  // Where the image's baseline is, dp from its top; null means it has none (a baseline-aligned row
  // leaves it at the top)
  defineViewState(ImageView, 'baseline', {
    order: 660,
    initial: null,
    units: 'dp',
    convert: (v, what) => {
      if (v == null) return null;
      const n = toNumber(v, what);
      if (n < 0) throw new RangeError(what + ': ' + n + ' is negative');
      return n;
    },
    apply: (standIn, value, page) => nativeSet(standIn, 'baseline', value === null ? -1 : px(page, value)),
  });
  // The baseline is the image's bottom edge (takes precedence over baseline)
  boolState(ImageView, 'baselineAlignBottom', 661, false);

  // ---- Drawable: color filter ----

  // Tints what the Drawable draws: null, or { color, mode }. mode is a blend mode (PorterDuff.Mode in
  // camelCase), default 'srcAtop'. Reads back a frozen copy with mode filled in. Same shape and same
  // messages as ImageView's colorFilter
  defineModelState(Drawable, 'colorFilter', {
    order: 890,
    initial: null,
    convert: (v, what) => {
      if (v == null) return null;
      if (!isObject(v)) throw new TypeError(what + ': expected an object { color, mode } or null, got ' + describeValue(v));
      if (v.color === undefined) throw new TypeError(what + ': required member color is undefined.');
      const color = colorState(v.color, what);
      if (color === IGNORE) return IGNORE;
      const mode = v.mode === undefined ? 'srcAtop' : enumProperty('porterDuffMode', v.mode, what + '.mode');
      if (mode === IGNORE) return IGNORE;
      return Object.freeze({ color, mode });
    },
    apply: (standIn, value) => nativeCall(standIn, '@drawableColorFilter',
                                          value === null ? [null, null] : [parseColor(value.color), value.mode]),
  });

  // ---- Auto-mirroring ----

  // Drawn flipped left to right when the view lays out right to left (layoutDirection)
  for (const Cls of [BitmapDrawable, RippleDrawable]) {
    defineModelState(Cls, 'isAutoMirrored', {
      order: 130,
      initial: false,
      convert: (v) => Boolean(v),
      apply: set('isAutoMirrored'),
    });
  }
  Object.defineProperty(AnimatedImageDrawable.prototype, 'isAutoMirrored', {
    get() { return nativeGet(this, 'isAutoMirrored'); },
    set(v) { nativeSet(this, 'isAutoMirrored', Boolean(v)); },
    enumerable: false,
    configurable: true,
  });

  // ---- BitmapDrawable: gravity, anti-aliasing ----

  // Where the image goes in the Drawable's bounds when it is not stretched to fill them: an array
  // of names, at most one per direction, plus the two clipping flags, with the same names and
  // messages as TextView.gravity (left and right included: Java's BitmapDrawable takes them; the
  // layout's gravity only takes start and end). The default fills both directions
  function gravityState(v, what) {
    if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': expected an array of gravity names, got ' + describeValue(v));
    }
    const names = Array.from(v, String);
    const horizontal = enumNames('gravityHorizontal');
    const vertical = enumNames('gravityVertical');
    const all = horizontal.concat(vertical, enumNames('gravityClip'));
    const seen = { horizontal: null, vertical: null };
    for (const name of names) {
      if (!all.includes(name)) {
        return ignored(what + ' has no value ' + JSON.stringify(name) + '; expected one of: ' + all.join(' / '));
      }
      for (const [axis, list] of [['horizontal', horizontal], ['vertical', vertical]]) {
        if (!list.includes(name)) continue;
        if (seen[axis] !== null && seen[axis] !== name) {
          return ignored(what + ': ' + JSON.stringify(seen[axis]) + ' and ' + JSON.stringify(name) + ' are both ' +
                         axis + '; give at most one per direction');
        }
        seen[axis] = name;
      }
    }
    return Object.freeze(names);
  }
  defineModelState(BitmapDrawable, 'gravity', {
    order: 140,
    initial: Object.freeze(['fillHorizontal', 'fillVertical']),
    convert: gravityState,
    apply: set('gravity'),
  });
  // Smooths the image's edges when it is drawn rotated or skewed
  defineModelState(BitmapDrawable, 'isAntiAlias', {
    order: 141,
    initial: false,
    convert: (v) => Boolean(v),
    apply: set('isAntiAlias'),
  });

  // ---- RippleDrawable's effect color (Android 12 and later) ----

  if (hasSdk(31)) {
    // The color of the sparkle drawn inside the ripple
    defineModelState(RippleDrawable, 'effectColor', {
      order: 105,
      initial: '#ffffff8d',
      convert: colorState,
      apply: (standIn, value) => nativeSet(standIn, 'effectColor', parseColor(value)),
    });
  }

  // ---- Typeface.createFromFile ----

  // Reads a font file (.ttf, .otf) from an absolute path (application.fileSystem.files, cache…).
  // Synchronous, as in Java. A missing file throws Java's RuntimeException. Fonts in the project's
  // assets/ are read with createFromAsset
  define(Typeface, 'createFromFile', function createFromFile(path) {
    requireArgs(arguments, 1, 'createFromFile', 'Typeface');
    const p = toText(path);
    if (p[0] !== '/') {
      throw new TypeError("createFromFile: path must be absolute (start with '/'), got '" + p + "'");
    }
    return nativeClassCallObject('Typeface', 'createFromFile', [p]);
  });
})
