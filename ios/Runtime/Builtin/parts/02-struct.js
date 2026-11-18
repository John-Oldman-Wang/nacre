// Structs: CGRect / CGPoint / CGSize and related
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const { define, toNumber } = ctx;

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
  // Arguments to struct constructors. Missing (undefined) means 0, consistent with the Web's new
  // DOMPoint(); a given value is converted to a number and throws if it isn't finite, instead of
  // silently becoming 0
  function num(v) {
    return v === undefined ? 0 : toNumber(v, 'a struct field');
  }

  const CGPoint = define(globalThis, 'CGPoint', class CGPoint {
    constructor(x, y) {
      defineStructFields(this, [['x', num(x)], ['y', num(y)]]);
    }
    toString() { return 'CGPoint(' + this.x + ', ' + this.y + ')'; }
  });

  const CGSize = define(globalThis, 'CGSize', class CGSize {
    constructor(width, height) {
      defineStructFields(this, [['width', num(width)], ['height', num(height)]]);
    }
    toString() { return 'CGSize(' + this.width + ', ' + this.height + ')'; }
  });

  // Frame rate range. preferred 0 means follow the hardware (the default is all three 0)
  const CAFrameRateRange = define(globalThis, 'CAFrameRateRange', class CAFrameRateRange {
    constructor(minimum, maximum, preferred) {
      defineStructFields(this, [['minimum', num(minimum)], ['maximum', num(maximum)],
                                ['preferred', num(preferred === undefined ? 0 : preferred)]]);
    }
    toString() {
      return 'CAFrameRateRange(' + this.minimum + ', ' + this.maximum + ', ' +
             this.preferred + ')';
    }
  });

  // The wire format is four flat numbers. The origin / size getters map them to ObjC's nested
  // {origin, size} structure; they live on the prototype, so they don't take part in JSON.stringify
  // and only the four flat fields go over the wire.
  const CGRect = define(globalThis, 'CGRect', class CGRect {
    constructor(x, y, width, height) {
      defineStructFields(this, [['x', num(x)], ['y', num(y)],
                                ['width', num(width)], ['height', num(height)]]);
    }
    get origin() { return new CGPoint(this.x, this.y); }
    get size() { return new CGSize(this.width, this.height); }
    toString() {
      return 'CGRect(' + this.x + ', ' + this.y + ', ' +
             this.width + ', ' + this.height + ')';
    }
  });

  const UIEdgeInsets = define(globalThis, 'UIEdgeInsets', class UIEdgeInsets {
    constructor(top, left, bottom, right) {
      defineStructFields(this, [['top', num(top)], ['left', num(left)],
                                ['bottom', num(bottom)], ['right', num(right)]]);
    }
    toString() {
      return 'UIEdgeInsets(' + this.top + ', ' + this.left + ', ' +
             this.bottom + ', ' + this.right + ')';
    }
  });

  // Directional edge insets. The only difference from UIEdgeInsets is left/right: leading is the
  // side where text starts (left in left-to-right languages), trailing the side where it ends
  const NSDirectionalEdgeInsets = define(globalThis, 'NSDirectionalEdgeInsets',
                                         class NSDirectionalEdgeInsets {
    constructor(top, leading, bottom, trailing) {
      defineStructFields(this, [['top', num(top)], ['leading', num(leading)],
                                ['bottom', num(bottom)], ['trailing', num(trailing)]]);
    }
    toString() {
      return 'NSDirectionalEdgeInsets(' + this.top + ', ' + this.leading + ', ' +
             this.bottom + ', ' + this.trailing + ')';
    }
  });

  // A 2×3 affine matrix:
  //
  //   | a  b  0 |
  //   | c  d  0 |
  //   | tx ty 1 |
  //
  // On the ObjC side it is built by a set of **C functions** (CGAffineTransformMakeScale and the
  // like), not methods. But those functions are all **pure arithmetic**: scale just fills in a and
  // d, rotation is a sin/cos pair. So they don't need to be exposed across the bridge; JS computes
  // them itself, and only the six numbers cross the bridge. This sidesteps the question of how to
  // expose C functions.
  const CGAffineTransform = define(globalThis, 'CGAffineTransform',
                                   class CGAffineTransform {
    constructor(a, b, c, d, tx, ty) {
      defineStructFields(this, [['a', num(a)], ['b', num(b)], ['c', num(c)],
                                ['d', num(d)], ['tx', num(tx)], ['ty', num(ty)]]);
    }

    /** Identity matrix: changes nothing */
    static get identity() { return new CGAffineTransform(1, 0, 0, 1, 0, 0); }
    /** Scale. With a single argument both axes are the same */
    static scale(sx, sy) {
      const x = num(sx);
      return new CGAffineTransform(x, 0, 0, sy === undefined ? x : num(sy), 0, 0);
    }
    /** Translation */
    static translation(tx, ty) {
      return new CGAffineTransform(1, 0, 0, 1, num(tx), num(ty));
    }
    /** Rotation, in **radians**, not degrees (same as Core Graphics) */
    static rotation(radians) {
      const r = num(radians);
      const cos = Math.cos(r);
      const sin = Math.sin(r);
      return new CGAffineTransform(cos, sin, -sin, cos, 0, 0);
    }

    /** Apply this first, then other; equivalent to CGAffineTransformConcat(this, other) */
    concat(other) {
      const o = structArg(other, TRANSFORM_FIELDS, 'concat');
      return new CGAffineTransform(
        this.a * o.a + this.b * o.c,
        this.a * o.b + this.b * o.d,
        this.c * o.a + this.d * o.c,
        this.c * o.b + this.d * o.d,
        this.tx * o.a + this.ty * o.c + o.tx,
        this.tx * o.b + this.ty * o.d + o.ty);
    }
    /**
     * Inverse matrix. Returns null when not invertible (determinant 0); doesn't throw and doesn't
     * quietly return the identity
     */
    invert() {
      const det = this.a * this.d - this.b * this.c;
      if (det === 0) return null;
      return new CGAffineTransform(
        this.d / det, -this.b / det, -this.c / det, this.a / det,
        (this.c * this.ty - this.d * this.tx) / det,
        (this.b * this.tx - this.a * this.ty) / det);
    }
    get isIdentity() {
      return this.a === 1 && this.b === 0 && this.c === 0 &&
             this.d === 1 && this.tx === 0 && this.ty === 0;
    }
    toString() {
      return 'CGAffineTransform(' + this.a + ', ' + this.b + ', ' + this.c +
             ', ' + this.d + ', ' + this.tx + ', ' + this.ty + ')';
    }
  });

  // What is read is always an instance of the struct class; what is written may be an instance or a
  // plain object with the same fields (lenient on write, strict on read, the same rule as colors).
  // A missing field throws instead of defaulting to 0, which would be a silent error.
  function structArg(value, fields, what) {
    if (value == null || typeof value !== 'object') {
      throw new TypeError(
        what + ' needs an object with all of: ' + fields.join(', '));
    }
    const out = {};
    for (const f of fields) {
      const n = Number(value[f]);
      if (!Number.isFinite(n)) {
        throw new TypeError(
          what + ' is missing ' + f + ', or it is not a finite number');
      }
      out[f] = n;
    }
    return out;
  }
  const RECT_FIELDS = ['x', 'y', 'width', 'height'];
  const POINT_FIELDS = ['x', 'y'];
  const SIZE_FIELDS = ['width', 'height'];
  const FRAME_RATE_FIELDS = ['minimum', 'maximum', 'preferred'];
  const INSETS_FIELDS = ['top', 'left', 'bottom', 'right'];
  const DIRECTIONAL_INSETS_FIELDS = ['top', 'leading', 'bottom', 'trailing'];
  const TRANSFORM_FIELDS = ['a', 'b', 'c', 'd', 'tx', 'ty'];
  const toRect = (o) => (o == null ? null : new CGRect(o.x, o.y, o.width, o.height));
  const toPoint = (o) => (o == null ? null : new CGPoint(o.x, o.y));
  const toSize = (o) => (o == null ? null : new CGSize(o.width, o.height));
  const toFrameRateRange = (o) =>
    (o == null ? null : new CAFrameRateRange(o.minimum, o.maximum, o.preferred));
  const toTransform = (o) =>
    (o == null ? null : new CGAffineTransform(o.a, o.b, o.c, o.d, o.tx, o.ty));
  const toInsets = (o) =>
    (o == null ? null : new UIEdgeInsets(o.top, o.left, o.bottom, o.right));
  const toDirectionalInsets = (o) =>
    (o == null ? null
               : new NSDirectionalEdgeInsets(o.top, o.leading, o.bottom, o.trailing));

  // ---- Empty shells of the inheritance chain ----
  // They mirror the ObjC inheritance; empty for now, so that members added later are inherited by
  // subclasses automatically.
  // NSObject is the ObjC root class, so it is also the root of every native class here.
  // It extends EventTarget: native objects firing events is the norm, so that goes into a base
  // class instead of each class inventing its own callbacks.

  // What this part provides
  Object.assign(ctx, {
    DIRECTIONAL_INSETS_FIELDS,
    FRAME_RATE_FIELDS,
    INSETS_FIELDS,
    POINT_FIELDS,
    RECT_FIELDS,
    SIZE_FIELDS,
    TRANSFORM_FIELDS,
    structArg,
    toDirectionalInsets,
    toFrameRateRange,
    toInsets,
    toPoint,
    toRect,
    toSize,
    toTransform,
  });
})
