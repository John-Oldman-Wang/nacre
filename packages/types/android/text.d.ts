// Text: the text styling and measurement on TextView, textAlignment on View, and Typeface.
//
// All members on views are state: what is written reads back (colors, gravity and textAlignment
// included), and it can be written while the view is free. The three layout values
// (resolvedTextSize, lineCount, baseline) are `null` while free.
//
// Lengths are dp. Font size, line height, the first and last baseline distances and autoSize follow
// `fontScaling`: when `true` they scale with the system font size (Android's sp, including the
// non-linear scaling from Android 14), when `false` they are plain dp.
//
// A wrong type throws a TypeError and a value out of range a RangeError; a misspelled enum name,
// color or font-variation-settings value logs a warning and leaves the value unchanged.

// ---- Enums ----

/** `TextView.ellipsize`: where the ellipsis goes when the text does not fit. */
type Ellipsize = 'start' | 'middle' | 'end' | 'marquee';

/** `View.textAlignment`, following View's TEXT_ALIGNMENT_ constants. */
type TextAlignment = 'inherit' | 'gravity' | 'textStart' | 'textEnd' | 'center' | 'viewStart' | 'viewEnd';

// ---- Typeface ----

/**
 * A font: a family with a weight and an italic flag. Immutable. JS cannot `new` it; get one from
 * the constants (`Typeface.SERIF`) or from `Typeface.create()` / `Typeface.createFromAsset()`.
 *
 * ```js
 * label.typeface = Typeface.create('serif', { weight: 700 });
 * ```
 */
declare class Typeface {
  private constructor();
  /** The default font. The same object on each read. */
  static readonly DEFAULT: Typeface;
  static readonly SANS_SERIF: Typeface;
  static readonly SERIF: Typeface;
  static readonly MONOSPACE: Typeface;
  /**
   * A font from a family. `family` is a `Typeface`, the name of a font family (`'serif'`,
   * `'sans-serif'`, `'monospace'`…), or `null` for the default family. An option not given follows
   * `family`'s own; with neither given the result is `family` itself.
   *
   * Throws a `RangeError` when `weight` is outside 1–1000.
   */
  static create(
    family: Typeface | string | null,
    options?: {
      /** The weight, 1–1000 (400 is regular, 700 bold). */
      weight?: number;
      italic?: boolean;
    } | null,
  ): Typeface;
  /**
   * Reads a font file (.ttf, .otf) from the project's assets/. `path` is relative to assets/.
   * Synchronous. When the file cannot be read it throws an `Error` named after Java's exception.
   */
  static createFromAsset(path: string): Typeface;
  /**
   * Reads a font file (.ttf, .otf) from an absolute path (`application.fileSystem.files` and the
   * like). Synchronous. A relative path throws a `TypeError`; a missing file throws an `Error` named
   * `'RuntimeException'`.
   */
  static createFromFile(path: string): Typeface;
  /** The weight, 1–1000. */
  readonly weight: number;
  readonly isItalic: boolean;
}

// ---- TextView ----

/** `TextView.textShadow`. Reads back as a frozen copy. */
interface TextShadow {
  /** The blur radius, in dp; 0 or more. */
  readonly radius: number;
  /** The horizontal offset, in dp. */
  readonly dx: number;
  /** The vertical offset, in dp. */
  readonly dy: number;
  /** The color, as written. */
  readonly color: string;
}

/**
 * `TextView.autoSize`: either a range of sizes (`min` to `max` in steps of `step`) or a list of
 * sizes. Sizes are dp and follow `fontScaling`. Reads back as a frozen copy.
 */
type TextAutoSize =
  | {
    /** The smallest size, in dp; greater than 0. */
    readonly min: number;
    /** The largest size, in dp; greater than `min`. */
    readonly max: number;
    /** The step between sizes, in dp; greater than 0. */
    readonly step: number;
  }
  | {
    /** The sizes to pick from, in dp; at least one, each greater than 0. */
    readonly sizes: readonly number[];
  };

interface TextView {
  /** The font. `null` is the system's default font. Defaults to `Typeface.DEFAULT`. */
  typeface: Typeface | null;
  /**
   * Variable font axes, in CSS font-variation-settings syntax (`"'wght' 700, 'wdth' 80"`). Axes the
   * font does not have are ignored. `null` means none. Defaults to `null`.
   */
  fontVariationSettings: string | null;
  /**
   * Font features, in CSS font-feature-settings syntax (`"'tnum'"` is tabular figures). `null` means
   * none. Defaults to `null`.
   */
  fontFeatureSettings: string | null;
  /**
   * The font size, in dp at a system font size of 1; with `fontScaling` it scales with the system
   * font size. 0 or more. Defaults to `14`.
   */
  textSize: number;
  /**
   * Whether `textSize`, `lineHeight`, the first and last baseline distances and `autoSize` scale with
   * the system font size. When `false` they are plain dp. Defaults to `true`.
   */
  fontScaling: boolean;
  /** Letter spacing, in em (multiples of the font size); can be negative. Defaults to `0`. */
  letterSpacing: number;
  /**
   * Whether to leave the font's extra space above and below the lines (for glyphs that stick out,
   * such as accents). Defaults to `true`.
   */
  includeFontPadding: boolean;
  /**
   * The line height, in dp (follows `fontScaling`); 0 or more. `null` is the font's own line height.
   * Defaults to `null`.
   */
  lineHeight: number | null;
  /**
   * The distance from the first line's baseline to the view's top edge, in dp (follows
   * `fontScaling`). When set it overrides `paddingTop`. `null` means not set. Defaults to `null`.
   */
  firstBaselineToTopHeight: number | null;
  /**
   * The distance from the last line's baseline to the view's bottom edge, in dp (follows
   * `fontScaling`). When set it overrides `paddingBottom`. `null` means not set. Defaults to `null`.
   */
  lastBaselineToBottomHeight: number | null;
  /** The text color. Defaults to `'#000000de'`. */
  textColor: string;
  /** The color behind selected text. Defaults to `'#00857766'`. */
  highlightColor: string;
  /** The text's shadow. `null` means none. Defaults to `null`. */
  textShadow: TextShadow | null;
  /** Defaults to `false`. */
  isUnderlineText: boolean;
  /** Defaults to `false`. */
  isStrikeThruText: boolean;
  /**
   * Where the text sits in the view: at most one name per direction, plus the clipping flags. Reads
   * back as a frozen copy of what was written. Defaults to `['start', 'top']`.
   */
  gravity: readonly (GravityHorizontal | GravityVertical | GravityClip)[];
  /** The most lines to show; 0 or more. `null` is unlimited. Defaults to `null`. */
  maxLines: number | null;
  /** Takes at least this many lines of height; 0 or more. Defaults to `0`. */
  minLines: number;
  /** Where to put the ellipsis when the text does not fit. `null` means none. Defaults to `null`. */
  ellipsize: Ellipsize | null;
  /** Whether the user can long-press to select and copy the text. Defaults to `false`. */
  isTextSelectable: boolean;
  /**
   * When the text does not fit, draw it at the largest of these sizes that fits. `null` turns it
   * off, and `textSize` applies again (including a value written while it was on). Defaults to
   * `null`.
   */
  autoSize: TextAutoSize | null;
  /**
   * The font size actually drawn, in dp: includes the system font size and `autoSize`. `null` while
   * free.
   */
  readonly resolvedTextSize: number | null;
  /** How many lines were laid out. `null` while free and before the first layout. */
  readonly lineCount: number | null;
  /**
   * The distance from the first line's baseline to the view's top edge, in dp. `null` while free
   * and before the first layout.
   */
  readonly baseline: number | null;
}

// ---- textAlignment on View ----

interface View {
  /** How the text is aligned. `'gravity'` follows the text's gravity. Defaults to `'gravity'`. */
  textAlignment: TextAlignment;
}
