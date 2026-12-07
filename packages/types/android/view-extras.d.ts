// More on View, ImageView, Drawable and Typeface: layout and text direction, touches under
// overlays, sensitive content, clicking while disabled, keeping the back gesture off parts of a
// view, clipping, sound effects; ImageView's baseline; Drawable's color filter; auto-mirroring;
// BitmapDrawable's gravity and anti-aliasing; RippleDrawable's effect color;
// Typeface.createFromFile.
//
// Everything except playSoundEffect() and createFromFile() is state: what is written reads back
// (rectangles and lists as frozen copies), and it can be written while the view or Drawable is not
// in use. Members marked optional only exist from a later Android, and are missing on older
// systems.

/**
 * Which way a view lays out: `'inherit'` follows the parent, `'locale'` the language.
 */
type LayoutDirection = 'ltr' | 'rtl' | 'inherit' | 'locale';

/**
 * Which way text runs:
 * - `'inherit'`: the parent's
 * - `'firstStrong'`: the first letter that has a direction decides
 * - `'anyRtl'`: right to left if any letter is
 * - `'ltr'`, `'rtl'`: fixed
 * - `'locale'`: the language's
 * - `'firstStrongLtr'`, `'firstStrongRtl'`: like `'firstStrong'`, with this when no letter decides
 */
type TextDirection =
  | 'inherit'
  | 'firstStrong'
  | 'anyRtl'
  | 'ltr'
  | 'rtl'
  | 'locale'
  | 'firstStrongLtr'
  | 'firstStrongRtl';

/**
 * Whether a view is hidden while the screen is shared or recorded: `'auto'` lets the system
 * decide (password fields and the like).
 */
type ContentSensitivity = 'auto' | 'sensitive' | 'notSensitive';

/** The system's sound effects. The four repeats are Android 12 and later. */
type SoundEffect =
  | 'click'
  | 'navigationLeft'
  | 'navigationUp'
  | 'navigationRight'
  | 'navigationDown'
  | 'navigationRepeatLeft'
  | 'navigationRepeatUp'
  | 'navigationRepeatRight'
  | 'navigationRepeatDown';

/** A rectangle in a view, in dp from its top left corner. */
interface ViewRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface View {
  /** Which way the view lays out. Defaults to `'inherit'`. */
  layoutDirection: LayoutDirection;
  /** Which way text in the view runs. Defaults to `'inherit'`. */
  textDirection: TextDirection;
  /** Drops touches while another window covers the view. Defaults to `false`. */
  filterTouchesWhenObscured: boolean;
  /** Whether the view is hidden while the screen is shared or recorded. Defaults to `'auto'`. Android 15 and later. */
  contentSensitivity?: ContentSensitivity;
  /** A view with `isEnabled = false` still gets `click` and `longclick`. Defaults to `false`. Android 12 and later. */
  allowClickWhenDisabled?: boolean;
  /**
   * Where a swipe in from the screen's left or right edge goes to the view instead of the system's
   * back gesture. Reads back a frozen copy. A negative size throws a `RangeError`. Defaults to `[]`.
   */
  systemGestureExclusionRects: readonly ViewRect[];
  /** Only draws what is inside this rectangle. `null` draws everything. Defaults to `null`. */
  clipBounds: ViewRect | null;
  /**
   * Plays one of the system's sound effects. Silent when `isSoundEffectsEnabled` is off or the user
   * turned off touch sounds. Throws an `InvalidStateError` `DOMException` while the view is free.
   */
  playSoundEffect(soundConstant: SoundEffect): void;
}

interface ImageView {
  /**
   * Where the image's baseline is, in dp from its top. `null` means it has none. A negative value
   * throws a `RangeError`. Defaults to `null`.
   */
  baseline: number | null;
  /** The baseline is the image's bottom edge (takes precedence over `baseline`). Defaults to `false`. */
  baselineAlignBottom: boolean;
}

interface Drawable {
  /** Tints what the Drawable draws. `null` means no tint. Defaults to `null`. */
  get colorFilter(): ImageColorFilter | null;
  set colorFilter(value: ImageColorFilterInit | null);
}

interface BitmapDrawable {
  /** Drawn flipped left to right when the view lays out right to left. Defaults to `false`. */
  isAutoMirrored: boolean;
  /**
   * Where the image goes in the Drawable's bounds: at most one name per direction. Reads back a
   * frozen copy. Defaults to `['fillHorizontal', 'fillVertical']`.
   */
  gravity: readonly (GravityHorizontal | GravityVertical | GravityClip)[];
  /** Smooths the image's edges when it is drawn rotated or skewed. Defaults to `false`. */
  isAntiAlias: boolean;
}

interface RippleDrawable {
  /** Drawn flipped left to right when the view lays out right to left. Defaults to `false`. */
  isAutoMirrored: boolean;
  /** The color of the sparkle inside the ripple. Defaults to `'#ffffff8d'`. Android 12 and later. */
  effectColor?: string;
}

interface AnimatedImageDrawable {
  /** Drawn flipped left to right when the view lays out right to left. Defaults to `false`. */
  isAutoMirrored: boolean;
}
