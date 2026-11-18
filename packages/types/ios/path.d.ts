// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Paths. Only the shape; drawing it is CAShapeLayer's job.

/**
 * A path: lines, curves and arcs, plus ready-made rectangles / ovals / rounded rectangles.
 *
 * ```js
 * const line = new UIBezierPath();
 * line.moveToPoint(new CGPoint(0, 60));
 * line.addLineToPoint(new CGPoint(40, 20));
 * line.addLineToPoint(new CGPoint(80, 50));
 *
 * const shape = new CAShapeLayer();
 * shape.path = line;
 * shape.strokeColor = 'systemBlue';
 * shape.fillColor = null;        // defaults to solid black; without this it is one dark blob
 * shape.lineWidth = 3;
 * shape.frame = card.bounds;
 * card.layer.addSublayer(shape);
 * ```
 *
 * **Angles are always in radians**, and UIKit's y axis points down: 0 radians points straight
 * right, and increasing angles go **clockwise**, the opposite of the direction taught in math
 * class.
 *
 * **There is no `fill()` / `stroke()` / `addClip()`**, nor the path's own `lineWidth` /
 * `lineCapStyle` / `lineJoinStyle` / `miterLimit` / `flatness`: they only serve those two
 * drawing methods, and drawing needs the current `CGContext`, which belongs inside an
 * overridden `drawRect:`; the runtime does not have that override point yet. When a path is
 * drawn on a `CAShapeLayer`, the **layer's** properties of the same names apply.
 *
 * There is no `bezierPathWithCGPath:` either: `CGPathRef` has no wrapper yet.
 */
declare class UIBezierPath extends NSObject {
  /** An empty path. */
  constructor();

  // ---- Ready-made shapes ----
  static bezierPathWithRect(rect: CGRectLike): UIBezierPath;
  /** The inscribed oval. A square gives a perfect circle. */
  static bezierPathWithOvalInRect(rect: CGRectLike): UIBezierPath;
  /**
   * A rounded rectangle. Two forms: `{ cornerRadius }` rounds all four corners equally;
   * `{ byRoundingCorners, cornerRadii }` picks corners, with the radius as a `CGSize` (horizontal
   * and vertical can differ).
   */
  static bezierPathWithRoundedRect(
    rect: CGRectLike,
    options:
      | { cornerRadius: number }
      | { byRoundingCorners: UIRectCorner[]; cornerRadii: CGSizeLike },
  ): UIBezierPath;
  /** An arc. All four options are required: the native side has no defaults here. */
  static bezierPathWithArcCenter(
    center: CGPointLike,
    options: {
      radius: number;
      startAngle: number;
      endAngle: number;
      clockwise: boolean;
    },
  ): UIBezierPath;

  // ---- Drawing your own ----
  /** Lifts the pen and moves to a point, starting a new subpath. */
  moveToPoint(point: CGPointLike): void;
  /**
   * Draws a straight line from `currentPoint`. Draws nothing when there is no `currentPoint` yet.
   */
  addLineToPoint(point: CGPointLike): void;
  /** A cubic Bézier, with two control points. */
  addCurveToPoint(
    point: CGPointLike,
    options: { controlPoint1: CGPointLike; controlPoint2: CGPointLike },
  ): void;
  /** A quadratic Bézier, with one control point. */
  addQuadCurveToPoint(
    point: CGPointLike,
    options: { controlPoint: CGPointLike },
  ): void;
  /**
   * Appends an arc. If there is already a `currentPoint`, a straight line to the arc's start is
   * drawn first.
   */
  addArcWithCenter(
    center: CGPointLike,
    options: {
      radius: number;
      startAngle: number;
      endAngle: number;
      clockwise: boolean;
    },
  ): void;
  /**
   * Connects back to the start of this subpath. Filling treats an open path as closed anyway, but
   * stroking shows the difference.
   */
  closePath(): void;
  removeAllPoints(): void;
  /**
   * Appends the whole of another path. A copy is appended; changing that path later does not affect
   * this one.
   */
  appendPath(path: UIBezierPath): void;
  /** Transforms **in place**; does not return a new path. */
  applyTransform(transform: CGAffineTransform): void;
  /**
   * A new path in the reverse direction; the original is unchanged. Direction only shows under the
   * `nonZero` fill rule.
   */
  bezierPathByReversingPath(): UIBezierPath;

  // ---- Queries ----
  /** Considers only the **filled area**, not the stroke; open paths are treated as closed. */
  containsPoint(point: CGPointLike): boolean;
  readonly isEmpty: boolean;
  /**
   * The smallest rectangle enclosing the path. Computed from **the path itself**, excluding line
   * width.
   */
  readonly bounds: CGRect;
  /** Where the pen is. (0, 0) for an empty path. */
  readonly currentPoint: CGPoint;
  /**
   * Defaults to `false`, i.e. `nonZero`.
   *
   * Note that drawing on a layer **ignores this** and uses `CAShapeLayer.fillRule`;
   * this only affects what `containsPoint()` decides.
   */
  usesEvenOddFillRule: boolean;
}
