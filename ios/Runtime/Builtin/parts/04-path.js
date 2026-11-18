// Paths: UIBezierPath
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    POINT_FIELDS,
    RECT_FIELDS,
    SIZE_FIELDS,
    TRANSFORM_FIELDS,
    constructNative,
    defineNativeClass,
    has,
    nativeCall,
    nativeCallObject,
    nativeClassCall,
    nativeGet,
    nativeSet,
    requireNative,
    structArg,
    toBoolean,
    toNumber,
    toPoint,
    toRect,
  } = ctx;

  const UIBezierPath = defineNativeClass('UIBezierPath', class UIBezierPath extends NSObject {
    constructor() {
      super();
      constructNative(this, new.target, 'UIBezierPath', []);
    }

    // ---- Ready-made shapes ----
    static bezierPathWithRect(rect) {
      return nativeClassCall('UIBezierPath', 'bezierPathWithRect:',
                             [structArg(rect, RECT_FIELDS, 'bezierPathWithRect')]);
    }
    // Inscribed ellipse. A square gives a perfect circle
    static bezierPathWithOvalInRect(rect) {
      return nativeClassCall('UIBezierPath', 'bezierPathWithOvalInRect:',
                             [structArg(rect, RECT_FIELDS, 'bezierPathWithOvalInRect')]);
    }
    // Two forms: { cornerRadius } rounds all four corners the same,
    // { byRoundingCorners, cornerRadii } picks corners, with the radii as a CGSize (horizontal and
    // vertical can differ)
    static bezierPathWithRoundedRect(rect, options) {
      const o = options || {};
      const r = structArg(rect, RECT_FIELDS, 'bezierPathWithRoundedRect');
      if (has(o, 'byRoundingCorners')) {
        return nativeClassCall(
          'UIBezierPath', 'bezierPathWithRoundedRect:byRoundingCorners:cornerRadii:',
          [r, o.byRoundingCorners,
           structArg(o.cornerRadii, SIZE_FIELDS, 'cornerRadii')]);
      }
      if (has(o, 'cornerRadius')) {
        return nativeClassCall('UIBezierPath', 'bezierPathWithRoundedRect:cornerRadius:',
                               [r, toNumber(o.cornerRadius, 'cornerRadius')]);
      }
      throw new TypeError('bezierPathWithRoundedRect needs { cornerRadius } ' +
                          'or { byRoundingCorners, cornerRadii }');
    }
    // An arc. All four options are required: native has no defaults here, and we don't invent any
    static bezierPathWithArcCenter(center, options) {
      const o = options || {};
      for (const key of ['radius', 'startAngle', 'endAngle', 'clockwise']) {
        if (!(key in o)) {
          throw new TypeError('bezierPathWithArcCenter needs { radius, startAngle, ' +
                              'endAngle, clockwise }; missing ' + key);
        }
      }
      return nativeClassCall(
        'UIBezierPath', 'bezierPathWithArcCenter:radius:startAngle:endAngle:clockwise:',
        [structArg(center, POINT_FIELDS, 'bezierPathWithArcCenter'),
         o.radius, o.startAngle, o.endAngle, o.clockwise]);
    }

    // ---- Drawing it yourself ----
    // Lift the pen and move somewhere, starting a new subpath
    moveToPoint(point) {
      nativeCall(this, 'moveToPoint:', [structArg(point, POINT_FIELDS, 'moveToPoint')]);
    }
    // A straight line from currentPoint. Draws nothing when there is no currentPoint
    addLineToPoint(point) {
      nativeCall(this, 'addLineToPoint:', [structArg(point, POINT_FIELDS, 'addLineToPoint')]);
    }
    // Cubic Bézier: two control points
    addCurveToPoint(point, options) {
      const o = options || {};
      nativeCall(this, 'addCurveToPoint:controlPoint1:controlPoint2:', [
        structArg(point, POINT_FIELDS, 'addCurveToPoint'),
        structArg(o.controlPoint1, POINT_FIELDS, 'controlPoint1'),
        structArg(o.controlPoint2, POINT_FIELDS, 'controlPoint2'),
      ]);
    }
    // Quadratic Bézier: one control point
    addQuadCurveToPoint(point, options) {
      const o = options || {};
      nativeCall(this, 'addQuadCurveToPoint:controlPoint:', [
        structArg(point, POINT_FIELDS, 'addQuadCurveToPoint'),
        structArg(o.controlPoint, POINT_FIELDS, 'controlPoint'),
      ]);
    }
    // Appends an arc. If there is already a currentPoint, a straight line is drawn to the arc's
    // start first
    addArcWithCenter(center, options) {
      const o = options || {};
      for (const key of ['radius', 'startAngle', 'endAngle', 'clockwise']) {
        if (!(key in o)) {
          throw new TypeError('addArcWithCenter needs { radius, startAngle, ' +
                              'endAngle, clockwise }; missing ' + key);
        }
      }
      nativeCall(this, 'addArcWithCenter:radius:startAngle:endAngle:clockwise:', [
        structArg(center, POINT_FIELDS, 'addArcWithCenter'),
        toNumber(o.radius, 'radius'), toNumber(o.startAngle, 'startAngle'),
        toNumber(o.endAngle, 'endAngle'), toBoolean(o.clockwise),
      ]);
    }
    // Connects back to the start of this subpath. Filling treats open paths as closed, but stroking
    // shows the difference
    closePath() { nativeCall(this, 'closePath', []); }
    removeAllPoints() { nativeCall(this, 'removeAllPoints', []); }
    // Appends another whole path. A copy is appended, so changing that path later doesn't affect
    // this one
    appendPath(path) { nativeCall(this, 'appendPath:', [path]); }
    // Transforms **in place**; doesn't return a new path
    applyTransform(transform) {
      nativeCall(this, 'applyTransform:',
                 [structArg(transform, TRANSFORM_FIELDS, 'applyTransform')]);
    }
    // A new path in reverse direction. Direction only shows with the nonZero fill rule
    bezierPathByReversingPath() {
      return nativeCallObject(this, 'bezierPathByReversingPath', []);
    }

    // ---- Queries ----
    // Only the **fill area** counts, not the stroke; open paths are treated as closed
    containsPoint(point) {
      return nativeCall(this, 'containsPoint:',
                        [structArg(point, POINT_FIELDS, 'containsPoint')]);
    }
    get isEmpty() {
      requireNative(this, 'isEmpty');
      return nativeGet(this, 'isEmpty');
    }
    // The smallest rectangle enclosing the path. Computed from the **path itself**, without line
    // width
    get bounds() {
      requireNative(this, 'bounds');
      return toRect(nativeGet(this, 'bounds'));
    }
    // Where the pen tip is. (0, 0) for an empty path
    get currentPoint() {
      requireNative(this, 'currentPoint');
      return toPoint(nativeGet(this, 'currentPoint'));
    }
    // Fill rule. Defaults to false = nonZero. Note that when drawn on a layer this is ignored and
    // CAShapeLayer.fillRule applies; this only affects what containsPoint reports
    get usesEvenOddFillRule() {
      requireNative(this, 'usesEvenOddFillRule');
      return nativeGet(this, 'usesEvenOddFillRule');
    }
    set usesEvenOddFillRule(value) {
      requireNative(this, 'usesEvenOddFillRule');
      nativeSet(this, 'usesEvenOddFillRule', toBoolean(value));
    }
  });


})
