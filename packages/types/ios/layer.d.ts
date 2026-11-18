// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Layers: geometry, hierarchy, appearance, plus gradients and shapes.

/**
 * Every `UIView` is backed by a layer (`view.layer`), and the layer is what actually draws.
 *
 * You can also create one yourself and attach it:
 *
 * ```js
 * const g = new CAGradientLayer();
 * g.colors = ['#5856D6', '#FF2D55'];
 * card.layoutIfNeeded();        // run the constraints first so bounds is real
 * g.frame = card.bounds;
 * card.layer.addSublayer(g);
 * ```
 *
 * **Sublayers do not take part in Auto Layout.** On iOS, `CALayer`'s `autoresizingMask` and
 * `layoutManager` are both marked `API_UNAVAILABLE(ios)`, and constraints only apply to views,
 * so a sublayer's `frame` must be set by hand, and set again whenever the view's size changes
 * (rotation, Dynamic Type, the keyboard). Native apps do this in `layoutSubviews`; the runtime
 * does not have that override point yet.
 *
 * Names such as `frame` / `bounds` / `opacity` / `isHidden` also exist on `UIView`. For the
 * view's own layer, **use the view's version** (the view is what takes part in layout); a
 * standalone sublayer has no view counterpart, so only these can be used there.
 */
declare class CALayer extends NSObject {
  constructor();

  // ---- Geometry ----
  /** A layer you create defaults to 0×0; nothing is visible until it is set. */
  get frame(): CGRect;
  set frame(value: CGRectLike);
  get bounds(): CGRect;
  set bounds(value: CGRectLike);
  /**
   * The layer's position in its superlayer. The anchor point defaults to the center, so this is the
   * **center point**, not the top-left corner.
   */
  get position(): CGPoint;
  set position(value: CGPointLike);
  /** Changes the stacking order without touching the order of `sublayers`. Defaults to 0. */
  zPosition: number;

  // ---- Hierarchy ----
  /**
   * Uses an image directly as this layer's content; `null` means no content.
   *
   * The object you wrote reads back as is. The content of a view's own layer is managed by the
   * view; do not write it.
   */
  contents: UIImage | null;
  readonly superlayer: CALayer | null;
  readonly sublayers: CALayer[];
  addSublayer(layer: CALayer): void;
  insertSublayer(
    layer: CALayer,
    options: { atIndex: number } | { above: CALayer } | { below: CALayer },
  ): void;
  removeFromSuperlayer(): void;

  // ---- Animation ----
  /**
   * Attaches an animation. **A copy is made here**: changing the original object after adding it
   * has no effect, and `animationForKey` returns that copy.
   *
   * Only one animation can exist per `forKey`; adding another replaces the previous one.
   */
  addAnimation(animation: CAAnimation, options?: { forKey?: string | null }): void;
  removeAllAnimations(): void;
  removeAnimationForKey(key: string): void;
  /** The keys of the animations currently attached. `[]` when there are none, not `null`. */
  animationKeys(): string[];
  /**
   * Returns **the copy the layer holds**. In the header's own words: changing any of its properties
   * is undefined behavior.
   */
  animationForKey(key: string): CAAnimation | null;

  // ---- Appearance ----
  /** 0…1. The `UIView` counterpart is `alpha`. */
  opacity: number;
  isHidden: boolean;
  /** Whether the parts of sublayers outside its `bounds` are clipped. Use with `cornerRadius`. */
  masksToBounds: boolean;
  /**
   * **Defaults to 1, not the screen's scale**, so drawing comes out blurry: on a 3x device set it
   * to 3.
   *
   * Measured: `view.layer` is **also 1** when the scene connects, so it cannot stand in for the
   * screen's scale; and neither `UIScreen` nor `UITraitCollection.displayScale` is exposed yet, so
   * for now 3 has to be hard-coded in JS.
   */
  contentsScale: number;
  /**
   * A `CGColorRef` in ObjC; on the JS side always a color string. The caveats for reading and
   * writing are exactly the same as for `borderColor`.
   */
  get backgroundColor(): string | null;
  set backgroundColor(value: ColorValue | null);

  // ---- Rounded corners ----
  /**
   * Corner radius. Rounds only the background; to round the content as well, also set
   * `view.clipsToBounds = true`.
   */
  cornerRadius: number;
  /**
   * `'continuous'` is the superellipse corner Apple itself uses, with a smoother transition than a
   * circular arc. Defaults to `'circular'`.
   */
  cornerCurve: CALayerCornerCurve;
  /** Which corners to round. A bitmask, so an array of strings. Defaults to all four corners. */
  maskedCorners: CACornerMask[];

  borderWidth: number;
  /**
   * A `CGColorRef` in ObjC; on the JS side always a color string.
   *
   * **Reading returns a newly created object**, so it is not `===` to what you wrote; and dynamic
   * colors (`'label'`, `'light-dark(…)'` and the like) are fixed at the moment of writing and no
   * longer follow light and dark mode.
   */
  get borderColor(): string | null;
  set borderColor(value: ColorValue | null);

  /**
   * Defaults to opaque black. But `shadowOpacity` defaults to 0, so setting only the color shows
   * nothing.
   */
  get shadowColor(): string | null;
  set shadowColor(value: ColorValue | null);
  /** Defaults to 0: shadows are not shown by default. */
  shadowOpacity: number;
  /** Blur radius. Defaults to 3. */
  shadowRadius: number;
  /** Defaults to (0, -3). UIKit's y axis points down, so a negative value offsets upward. */
  get shadowOffset(): CGSize;
  set shadowOffset(value: CGSizeLike);
}

/**
 * A gradient layer: along a straight line (`axial`), outward from the center (`radial`), or
 * around the center (`conic`).
 *
 * It is a layer, so like any other sublayer **you set its `frame` yourself**. Give at least two
 * colors, or nothing is visible.
 */
declare class CAGradientLayer extends CALayer {
  constructor();

  /**
   * The colors the gradient passes through, in order.
   *
   * You write strings (or `UIColor`s); **they read back as strings, but not necessarily the
   * strings you wrote**: the native side stores `CGColor`s, so dynamic colors are fixed at the
   * moment of writing and only the concrete color resolved then reads back.
   */
  get colors(): (string | null)[];
  set colors(value: ColorValue[]);
  /**
   * Where each color falls in 0…1. `null` spaces them evenly (the default); the count must match
   * `colors`.
   */
  locations: number[] | null;
  /**
   * Unit coordinates, not points: (0, 0) is the top-left corner and (1, 1) the bottom-right.
   * Defaults to (0.5, 0) to (0.5, 1), i.e. top to bottom.
   *
   * For `radial`, `startPoint` is the center and `endPoint` sets the radius;
   * for `conic`, `startPoint` is the center and `endPoint` sets the starting angle.
   */
  get startPoint(): CGPoint;
  set startPoint(value: CGPointLike);
  get endPoint(): CGPoint;
  set endPoint(value: CGPointLike);
  type: CAGradientLayerType;
}

/**
 * A layer that draws a path. Polylines, sectors, pie charts and candlestick charts all rely on it.
 *
 * ```js
 * const shape = new CAShapeLayer();
 * shape.path = somePath;
 * shape.strokeColor = 'systemBlue';
 * shape.fillColor = null;        // defaults to **solid black**; must be set if you only want lines
 * shape.lineWidth = 3;
 * shape.frame = card.bounds;     // like other sublayers, set it yourself
 * card.layer.addSublayer(shape);
 * ```
 *
 * It does not measure itself: `path` coordinates are **points in the layer's own coordinate
 * space**, unrelated to the size of `frame`, and parts of the path outside it are still drawn
 * (unless `masksToBounds`).
 */
declare class CAShapeLayer extends CALayer {
  constructor();

  /**
   * The path to draw. `null` draws nothing.
   *
   * **The object you wrote is returned as is**: the native side stores a `CGPath` and could only
   * wrap a new `UIBezierPath` when reading, so the JS side keeps a record of it. Once the wrapper
   * has been collected and recreated, that record is gone and reading gives a new object rebuilt
   * from the native value.
   *
   * One more thing: a **copy** is stored. Changing that `UIBezierPath` after writing it does not
   * change the layer; assign it again.
   */
  get path(): UIBezierPath | null;
  set path(value: UIBezierPath | null);

  // ---- Fill ----
  /**
   * Defaults to **black**, not transparent: if you only want a line, remember to set it to `null`.
   */
  get fillColor(): string | null;
  set fillColor(value: ColorValue | null);
  /**
   * The difference only shows when the path intersects itself or is nested. Defaults to
   * `'nonZero'`.
   */
  fillRule: CAShapeLayerFillRule;

  // ---- Stroke ----
  /** Defaults to `null`, so setting only `lineWidth` shows no line. */
  get strokeColor(): string | null;
  set strokeColor(value: ColorValue | null);
  /** Defaults to 1. The line **straddles the path**, half on each side. */
  lineWidth: number;
  lineCap: CAShapeLayerLineCap;
  lineJoin: CAShapeLayerLineJoin;
  /** How sharp a corner may get before it is cut flat into a `bevel`. Defaults to 10. */
  miterLimit: number;
  /**
   * Strokes only a portion of the path, 0…1. With an animation it can make a line "draw itself";
   * without one, setting it directly also works as a progress bar.
   */
  strokeStart: number;
  strokeEnd: number;
  /** Dashes: lengths to draw and to skip, cycled in order. `null` is a solid line (the default). */
  lineDashPattern: number[] | null;
  /** Where the dash pattern starts. Defaults to 0. */
  lineDashPhase: number;
}
