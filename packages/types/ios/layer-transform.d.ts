// 3D transforms and masks for layers: CATransform3D, and CALayer's transform /
// sublayerTransform / isDoubleSided / mask.

/**
 * A 4×4 matrix: a layer's 3D transform. Like Core Animation it uses row vectors: translation is
 * in the fourth row (`m41` `m42` `m43`) and perspective in `m34` (commonly `-1 / distance`).
 * Fields are read-only; writing one throws `TypeError`.
 *
 * When writing to a layer, a plain object with all 16 fields also works, such as
 * `{ ...CATransform3D.identity, m34: -1 / 500 }`.
 */
declare class CATransform3D {
  /** Omitted fields are 0. */
  constructor(
    m11?: number, m12?: number, m13?: number, m14?: number,
    m21?: number, m22?: number, m23?: number, m24?: number,
    m31?: number, m32?: number, m33?: number, m34?: number,
    m41?: number, m42?: number, m43?: number, m44?: number,
  );
  readonly m11: number; readonly m12: number; readonly m13: number; readonly m14: number;
  readonly m21: number; readonly m22: number; readonly m23: number; readonly m24: number;
  readonly m31: number; readonly m32: number; readonly m33: number; readonly m34: number;
  readonly m41: number; readonly m42: number; readonly m43: number; readonly m44: number;

  /** The identity matrix: changes nothing (`CATransform3DIdentity`). */
  static readonly identity: CATransform3D;
  /** Translation, in pt. `tz` defaults to 0 (`CATransform3DMakeTranslation`). */
  static translation(tx: number, ty: number, tz?: number): CATransform3D;
  /**
   * Scale, as factors. With one argument x and y are equal; `sz` defaults to 1
   * (`CATransform3DMakeScale`).
   */
  static scale(sx: number, sy?: number, sz?: number): CATransform3D;
  /**
   * Rotation about the axis (x, y, z), in radians, right-hand rule. A zero axis throws `RangeError`
   * (`CATransform3DMakeRotation`).
   */
  static rotation(radians: number, x: number, y: number, z: number): CATransform3D;
  /** Turns a 2D affine transform into a 3D one (`CATransform3DMakeAffineTransform`). */
  static fromAffineTransform(transform: CGAffineTransform): CATransform3D;

  /** Applies this transform first, then `other` (`CATransform3DConcat(self, other)`). */
  concat(other: CATransform3DLike): CATransform3D;
  /** Translates first, then applies this transform (`CATransform3DTranslate`). */
  translate(tx: number, ty: number, tz?: number): CATransform3D;
  /** Scales first, then applies this transform (`CATransform3DScale`). */
  scale(sx: number, sy?: number, sz?: number): CATransform3D;
  /** Rotates first, then applies this transform (`CATransform3DRotate`). */
  rotate(radians: number, x: number, y: number, z: number): CATransform3D;
  /** The inverse matrix. `null` when it is not invertible. */
  invert(): CATransform3D | null;
  readonly isIdentity: boolean;
  /** Whether it can be represented as a 2D affine transform (`CATransform3DIsAffine`). */
  readonly isAffine: boolean;
  /** The 2D part (`CATransform3DGetAffineTransform`). */
  readonly affineTransform: CGAffineTransform;
  toString(): string;
}

/** The shapes accepted when writing: a `CATransform3D`, or a plain object with all 16 fields. */
type CATransform3DLike = CATransform3D | {
  m11: number; m12: number; m13: number; m14: number;
  m21: number; m22: number; m23: number; m24: number;
  m31: number; m32: number; m33: number; m34: number;
  m41: number; m42: number; m43: number; m44: number;
};

interface CALayer {
  /** The layer's 3D transform, applied around `anchorPoint`. Defaults to the identity matrix. */
  get transform(): CATransform3D;
  set transform(value: CATransform3DLike);
  /**
   * A transform applied to all sublayers together, commonly to give a group of sublayers a shared
   * perspective. Defaults to the identity matrix.
   */
  get sublayerTransform(): CATransform3D;
  set sublayerTransform(value: CATransform3DLike);
  /** Whether it is still drawn when turned to face away. Defaults to `true`. */
  isDoubleSided: boolean;
  /** Mask: only the opaque parts of the mask layer are shown. Defaults to `null`. */
  mask: CALayer | null;
}
