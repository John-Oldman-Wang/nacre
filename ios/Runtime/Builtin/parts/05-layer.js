// Layers: CALayer and its subclasses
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
    constructNative,
    defineNativeClass,
    disown,
    has,
    kHandle,
    nativeCall,
    nativeCallObject,
    nativeGet,
    nativeGetObject,
    nativeGetObjectArray,
    nativeGetOwned,
    nativeSet,
    nativeSetObjectArray,
    nativeSetOwned,
    ownAll,
    ownOne,
    ownedValue,
    requireNative,
    structArg,
    toBoolean,
    toInteger,
    toNumber,
    toNumbersOrNull,
    toPoint,
    toRect,
    toSize,
    toText,
    toTextOrNull,
  } = ctx;

  // These are defined in later parts, so forward to them (the original was one big IIFE relying on
  // function hoisting)
  const colorArg = (...a) => ctx.colorArg(...a);
  const colorString = (...a) => ctx.colorString(...a);

  const CALayer = defineNativeClass('CALayer', class CALayer extends NSObject {
    constructor() {
      super();
      constructNative(this, new.target, 'CALayer', []);
    }

    // ---- Geometry ----
    // A layer you create is 0×0 by default; without setting frame nothing is visible
    get frame() {
      requireNative(this, 'frame');
      return toRect(nativeGet(this, 'frame'));
    }
    set frame(value) {
      requireNative(this, 'frame');
      nativeSet(this, 'frame', structArg(value, RECT_FIELDS, 'frame'));
    }
    get bounds() {
      requireNative(this, 'bounds');
      return toRect(nativeGet(this, 'bounds'));
    }
    set bounds(value) {
      requireNative(this, 'bounds');
      nativeSet(this, 'bounds', structArg(value, RECT_FIELDS, 'bounds'));
    }
    // The layer's position in its superlayer. The anchor point is in the center by default, so this
    // is the center point, not the top-left corner
    get position() {
      requireNative(this, 'position');
      return toPoint(nativeGet(this, 'position'));
    }
    set position(value) {
      requireNative(this, 'position');
      nativeSet(this, 'position', structArg(value, POINT_FIELDS, 'position'));
    }
    // Changes the stacking order without touching the order of sublayers. Defaults to 0
    get zPosition() {
      requireNative(this, 'zPosition');
      return nativeGet(this, 'zPosition');
    }
    set zPosition(value) {
      requireNative(this, 'zPosition');
      nativeSet(this, 'zPosition', toNumber(value, 'zPosition'));
    }

    // ---- Content ----
    // Uses an image directly as this layer's content. null means no content.
    //
    // **The object you write is returned as is**: native stores a CGImage, and reading back could
    // only wrap a new UIImage, so the JS side keeps a copy, the same approach as CAShapeLayer.path.
    // Content not written from JS (for example an image view's own layer) reads back as a newly
    // wrapped object; content a view draws itself isn't an image and reads as null.
    get contents() {
      const mine = ownedValue(this, 'contents');
      return mine === undefined ? nativeGetObject(this, 'contents') : mine;
    }
    set contents(value) {
      nativeSetOwned(this, 'contents', value);
    }

    // ---- Hierarchy ----
    get superlayer() { return nativeGetObject(this, 'superlayer'); }
    // Reading also rebuilds this level's list of held objects from the native truth (see "Ownership
    // mirror")
    get sublayers() {
      return ownAll(this, 'sublayers', nativeGetObjectArray(this, 'sublayers'));
    }
    addSublayer(layer) {
      const from = superlayerOf(layer);
      nativeCall(this, 'addSublayer:', [layer]);
      disown(from, 'sublayers', layer);
      ownOne(this, 'sublayers', layer);
    }
    insertSublayer(layer, options) {
      const o = options || {};
      const from = superlayerOf(layer);
      if (has(o, 'atIndex')) {
        nativeCall(this, 'insertSublayer:atIndex:', [layer, toInteger(o.atIndex, 'atIndex')]);
      } else if (has(o, 'above')) {
        nativeCall(this, 'insertSublayer:above:', [layer, o.above]);
      } else if (has(o, 'below')) {
        nativeCall(this, 'insertSublayer:below:', [layer, o.below]);
      } else {
        throw new TypeError(
          'insertSublayer needs one of { atIndex } / { above } / { below }');
      }
      disown(from, 'sublayers', layer);
      ownOne(this, 'sublayers', layer);
    }
    removeFromSuperlayer() {
      const from = superlayerOf(this);
      nativeCall(this, 'removeFromSuperlayer', []);
      disown(from, 'sublayers', this);
    }

    // ---- Animation ----
    //
    // **addAnimation copies the animation.** Changing the original object afterwards has no effect,
    // and animationForKey reads back the copy, not the object you gave.
    //
    // The JS side records an ownership edge so the layer's wrapper keeps the animation's wrapper
    // alive: native keeps the copy alive, but events are dispatched to **the original**, and once
    // its wrapper is gone nobody receives them.
    addAnimation(animation, options) {
      const o = options || {};
      nativeCall(this, 'addAnimation:forKey:',
                 [animation, toTextOrNull(o.forKey)]);
      ownOne(this, 'animations', animation);
    }
    removeAllAnimations() {
      nativeCall(this, 'removeAllAnimations', []);
      ownAll(this, 'animations', []);
    }
    // The ownership edge isn't removed here: what reads back is the copy, so the original object
    // can't be identified. Keeping an extra reference is harmless (the trade-off the ownership
    // mirror makes throughout); keeping too few is what causes errors
    removeAnimationForKey(key) {
      nativeCall(this, 'removeAnimationForKey:', [toText(key)]);
    }
    // Gives [] when there are no animations, not null
    animationKeys() { return nativeCall(this, 'animationKeys', []); }
    // Returns **the copy the layer holds**. In the header's words, modifying any of its properties
    // is undefined behavior
    animationForKey(key) { return nativeCallObject(this, 'animationForKey:', [toText(key)]); }

    // ---- Appearance ----
    get opacity() {
      requireNative(this, 'opacity');
      return nativeGet(this, 'opacity');
    }
    set opacity(value) {
      requireNative(this, 'opacity');
      nativeSet(this, 'opacity', toNumber(value, 'opacity'));
    }
    get isHidden() {
      requireNative(this, 'isHidden');
      return nativeGet(this, 'isHidden');
    }
    set isHidden(value) {
      requireNative(this, 'isHidden');
      nativeSet(this, 'isHidden', toBoolean(value));
    }
    // Whether parts of sublayers outside its bounds are clipped. Use together with cornerRadius
    get masksToBounds() {
      requireNative(this, 'masksToBounds');
      return nativeGet(this, 'masksToBounds');
    }
    set masksToBounds(value) {
      requireNative(this, 'masksToBounds');
      nativeSet(this, 'masksToBounds', toBoolean(value));
    }
    // **Defaults to 1, not the screen's scale**, so drawing comes out blurry. Measured: view.layer
    // is **also 1** when the scene connects, so it can't stand in for the screen scale
    get contentsScale() {
      requireNative(this, 'contentsScale');
      return nativeGet(this, 'contentsScale');
    }
    set contentsScale(value) {
      requireNative(this, 'contentsScale');
      nativeSet(this, 'contentsScale', toNumber(value, 'contentsScale'));
    }
    get backgroundColor() { return colorString(nativeGetOwned(this, 'backgroundColor')); }
    set backgroundColor(value) { {
      const color = colorArg(value, 'backgroundColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'backgroundColor', color);
    }; }

    // ---- Rounded corners ----
    get cornerRadius() {
      requireNative(this, 'cornerRadius');
      return nativeGet(this, 'cornerRadius');
    }
    set cornerRadius(value) {
      requireNative(this, 'cornerRadius');
      nativeSet(this, 'cornerRadius', toNumber(value, 'cornerRadius'));
    }
    // 'continuous' is the corner Apple itself uses (a superellipse); its transition is smoother
    // than a circular arc.
    // Icons and cards use it; the default is 'circular'
    get cornerCurve() {
      requireNative(this, 'cornerCurve');
      return nativeGet(this, 'cornerCurve');
    }
    set cornerCurve(value) {
      requireNative(this, 'cornerCurve');
      nativeSet(this, 'cornerCurve', value);
    }
    // Which corners are rounded. A bitmask, so an array of strings.
    // UIKit's y axis points down, so minY is the top edge: minXMinY is the top-left corner
    get maskedCorners() {
      requireNative(this, 'maskedCorners');
      return nativeGet(this, 'maskedCorners');
    }
    set maskedCorners(value) {
      requireNative(this, 'maskedCorners');
      nativeSet(this, 'maskedCorners', value);
    }

    // ---- Border ----
    get borderWidth() {
      requireNative(this, 'borderWidth');
      return nativeGet(this, 'borderWidth');
    }
    set borderWidth(value) {
      requireNative(this, 'borderWidth');
      nativeSet(this, 'borderWidth', toNumber(value, 'borderWidth'));
    }
    // In ObjC this is a CGColorRef; the JS side uses UIColor throughout. **Reading gives a newly
    // created object**, and a dynamic color is frozen at the moment it is written
    get borderColor() { return colorString(nativeGetOwned(this, 'borderColor')); }
    set borderColor(value) { {
      const color = colorArg(value, 'borderColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'borderColor', color);
    }; }

    // ---- Shadow ----
    // opacity defaults to 0, so setting only the color shows nothing
    get shadowColor() { return colorString(nativeGetOwned(this, 'shadowColor')); }
    set shadowColor(value) { {
      const color = colorArg(value, 'shadowColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'shadowColor', color);
    }; }
    get shadowOpacity() {
      requireNative(this, 'shadowOpacity');
      return nativeGet(this, 'shadowOpacity');
    }
    set shadowOpacity(value) {
      requireNative(this, 'shadowOpacity');
      nativeSet(this, 'shadowOpacity', toNumber(value, 'shadowOpacity'));
    }
    get shadowRadius() {
      requireNative(this, 'shadowRadius');
      return nativeGet(this, 'shadowRadius');
    }
    set shadowRadius(value) {
      requireNative(this, 'shadowRadius');
      nativeSet(this, 'shadowRadius', toNumber(value, 'shadowRadius'));
    }
    get shadowOffset() {
      requireNative(this, 'shadowOffset');
      return toSize(nativeGet(this, 'shadowOffset'));
    }
    set shadowOffset(value) {
      requireNative(this, 'shadowOffset');
      nativeSet(this, 'shadowOffset', structArg(value, SIZE_FIELDS, 'shadowOffset'));
    }
  });

  function superlayerOf(layer) {
    if (layer == null || layer[kHandle] === undefined) return null;
    return nativeGetObject(layer, 'superlayer');
  }

  // Gradients. Along a straight line (axial), outward from the center (radial), or around the
  // center (conic).
  //
  // It is a layer, so like any other layer you set its frame yourself. Give at least two colors,
  // otherwise nothing shows.
  defineNativeClass('CAGradientLayer', class CAGradientLayer extends CALayer {
    constructor() {
      super();
      constructNative(this, new.target, 'CAGradientLayer', []);
    }

    // The colors the gradient passes through, in order. Strings (or UIColor) are written; **strings
    // are read back, but not necessarily the string that was written**: native stores CGColors, a
    // dynamic color is frozen when written, and reading back yields only the concrete color
    // resolved at that time
    get colors() {
      return nativeGetObjectArray(this, 'colors').map(colorString);
    }
    set colors(value) {
      const list = [];
      for (const v of Array.from(value || [])) {
        const color = colorArg(v, 'colors');
        if (color === undefined) return;   // invalid, already warned; write nothing at all
        list.push(color);
      }
      nativeSetObjectArray(this, 'colors', list);
      ownAll(this, 'colors', list);
    }
    // Where each color falls in 0…1. null means evenly spaced (the default); the count must match
    // colors
    get locations() {
      requireNative(this, 'locations');
      return nativeGet(this, 'locations');
    }
    set locations(value) {
      requireNative(this, 'locations');
      nativeSet(this, 'locations', toNumbersOrNull(value, 'locations'));
    }
    // Unit coordinates, not points: (0,0) is the top-left corner, (1,1) the bottom-right. Defaults
    // to (0.5,0) to (0.5,1), i.e. top to bottom. For radial, startPoint is the center and endPoint
    // sets the radius; for conic, startPoint is the center and endPoint sets the starting angle
    get startPoint() {
      requireNative(this, 'startPoint');
      return toPoint(nativeGet(this, 'startPoint'));
    }
    set startPoint(value) {
      requireNative(this, 'startPoint');
      nativeSet(this, 'startPoint', structArg(value, POINT_FIELDS, 'startPoint'));
    }
    get endPoint() {
      requireNative(this, 'endPoint');
      return toPoint(nativeGet(this, 'endPoint'));
    }
    set endPoint(value) {
      requireNative(this, 'endPoint');
      nativeSet(this, 'endPoint', structArg(value, POINT_FIELDS, 'endPoint'));
    }
    get type() {
      requireNative(this, 'type');
      return nativeGet(this, 'type');
    }
    set type(value) {
      requireNative(this, 'type');
      nativeSet(this, 'type', value);
    }
  });

  // A layer that draws a path. Polylines, sectors, pie charts and candlestick charts all use it.
  //
  // It doesn't size itself: path coordinates are **points in the layer's own coordinate space**,
  // unrelated to the frame's size, and parts of the path outside it are still drawn (unless
  // masksToBounds).
  defineNativeClass('CAShapeLayer', class CAShapeLayer extends CALayer {
    constructor() {
      super();
      constructNative(this, new.target, 'CAShapeLayer', []);
    }

    // The path to draw. null draws nothing.
    //
    // **The object you write is returned as is**: native stores a CGPath, and reading back could
    // only wrap a new UIBezierPath, so the JS side keeps a copy. Once the wrapper has been
    // collected and rebuilt the mirror is gone, and reading gives a new object rebuilt from native;
    // the same rule as sublayers: rebuild the whole level from the native truth.
    //
    // One more thing: the path is **a stored copy**. Changing the UIBezierPath after writing it
    // doesn't change the layer; assign it again.
    get path() {
      const mine = ownedValue(this, 'path');
      return mine === undefined ? nativeGetObject(this, 'path') : mine;
    }
    set path(value) {
      nativeSetOwned(this, 'path', value);
    }

    // ---- Fill ----
    // Defaults to black, **not transparent**: if you only want a line, remember to set it to null
    get fillColor() { return colorString(nativeGetOwned(this, 'fillColor')); }
    set fillColor(value) { {
      if (value == null) { nativeSetOwned(this, 'fillColor', null); return; }
      const color = colorArg(value, 'fillColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'fillColor', color);
    }; }
    // Only makes a difference when the path intersects itself or is nested. Defaults to 'nonZero'
    get fillRule() {
      requireNative(this, 'fillRule');
      return nativeGet(this, 'fillRule');
    }
    set fillRule(value) {
      requireNative(this, 'fillRule');
      nativeSet(this, 'fillRule', value);
    }

    // ---- Stroke ----
    // Defaults to null, so setting only lineWidth shows no line
    get strokeColor() { return colorString(nativeGetOwned(this, 'strokeColor')); }
    set strokeColor(value) { {
      if (value == null) { nativeSetOwned(this, 'strokeColor', null); return; }
      const color = colorArg(value, 'strokeColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'strokeColor', color);
    }; }
    // Defaults to 1. The line **straddles the path**, half on each side
    get lineWidth() {
      requireNative(this, 'lineWidth');
      return nativeGet(this, 'lineWidth');
    }
    set lineWidth(value) {
      requireNative(this, 'lineWidth');
      nativeSet(this, 'lineWidth', toNumber(value, 'lineWidth'));
    }
    // Line cap: 'butt' (default, cut flush) / 'round' / 'square'
    get lineCap() {
      requireNative(this, 'lineCap');
      return nativeGet(this, 'lineCap');
    }
    set lineCap(value) {
      requireNative(this, 'lineCap');
      nativeSet(this, 'lineCap', value);
    }
    // Corners: 'miter' (default, sharp) / 'round' / 'bevel'
    get lineJoin() {
      requireNative(this, 'lineJoin');
      return nativeGet(this, 'lineJoin');
    }
    set lineJoin(value) {
      requireNative(this, 'lineJoin');
      nativeSet(this, 'lineJoin', value);
    }
    // How sharp a miter can get before it is beveled. Defaults to 10
    get miterLimit() {
      requireNative(this, 'miterLimit');
      return nativeGet(this, 'miterLimit');
    }
    set miterLimit(value) {
      requireNative(this, 'miterLimit');
      nativeSet(this, 'miterLimit', toNumber(value, 'miterLimit'));
    }
    // Strokes only a segment of the path, 0…1. With animation it can make "the line draws itself";
    // without animation, setting it directly also makes a progress bar
    get strokeStart() {
      requireNative(this, 'strokeStart');
      return nativeGet(this, 'strokeStart');
    }
    set strokeStart(value) {
      requireNative(this, 'strokeStart');
      nativeSet(this, 'strokeStart', toNumber(value, 'strokeStart'));
    }
    get strokeEnd() {
      requireNative(this, 'strokeEnd');
      return nativeGet(this, 'strokeEnd');
    }
    set strokeEnd(value) {
      requireNative(this, 'strokeEnd');
      nativeSet(this, 'strokeEnd', toNumber(value, 'strokeEnd'));
    }
    // Dashes: how long to draw, how long to skip, cycling in order. null is a solid line (the
    // default)
    get lineDashPattern() {
      requireNative(this, 'lineDashPattern');
      return nativeGet(this, 'lineDashPattern');
    }
    set lineDashPattern(value) {
      requireNative(this, 'lineDashPattern');
      nativeSet(this, 'lineDashPattern', toNumbersOrNull(value, 'lineDashPattern'));
    }
    // Where the dash pattern starts. Defaults to 0
    get lineDashPhase() {
      requireNative(this, 'lineDashPhase');
      return nativeGet(this, 'lineDashPhase');
    }
    set lineDashPhase(value) {
      requireNative(this, 'lineDashPhase');
      nativeSet(this, 'lineDashPhase', toNumber(value, 'lineDashPhase'));
    }
  });

  // WebSocket.
  //
  // An upper-layer standard, in the same position as fetch: underneath is
  // NSURLSessionWebSocketTask, but that class isn't exposed. Its shape follows the Web, **with two
  // additions**:
  //
  //   headers   The browser constructor can't set headers; that is a historical limit of the Web,
  //             not of the protocol. Real apps need Authorization
  //   ping()    A protocol-level ping; RFC 6455 requires the peer to answer with a Pong, with no
  //             help from the server application. Browsers don't offer this API, so only
  //             application-level heartbeats are possible there
  //
  // readyState **is a number**: the one place where we break the "enums are always strings" rule
  // for Web compatibility, so that `ws.readyState === WebSocket.OPEN` in code brought over from the
  // Web / React Native runs unchanged.

})
