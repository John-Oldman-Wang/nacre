// Text layout on TextView: line breaking, hyphenation, justification, CJK line breaking, the text's
// languages, marquee repeats, horizontal scaling, line height and font metrics, selecting all on
// focus, the cursor and the selection handles; the keyboard's languages on EditText.
//
// All of it is state: what is written reads back (lists and metrics as frozen copies), and it can
// be written while the view is free. A misspelled name or a language tag that is not well-formed
// logs a warning and leaves the value unchanged. Members marked optional only exist from a later
// Android, and are missing on older systems.

/**
 * How lines are broken:
 * - `'simple'`: as early as fits
 * - `'highQuality'`: looks at the whole paragraph
 * - `'balanced'`: lines of similar length
 */
type BreakStrategy = 'simple' | 'highQuality' | 'balanced';

/**
 * How often words are hyphenated at the end of a line. `'normalFast'` and `'fullFast'` (Android 13
 * and later) use a faster, less precise hyphenator.
 */
type HyphenationFrequency = 'none' | 'normal' | 'full' | 'normalFast' | 'fullFast';

/**
 * How lines are justified: `'interWord'` stretches the spaces between words, `'interCharacter'`
 * (Android 15 and later) the space between characters.
 */
type JustificationMode = 'none' | 'interWord' | 'interCharacter';

/**
 * How strictly line breaks follow CJK rules (which characters may not start or end a line).
 * `'noBreak'` keeps the text on one line where possible, `'auto'` picks by the text's language;
 * both Android 15 and later.
 */
type LineBreakStyle = 'none' | 'loose' | 'normal' | 'strict' | 'noBreak' | 'auto';

/**
 * Where Japanese and Korean lines break: `'none'` between characters, `'phrase'` between phrases,
 * `'auto'` (Android 15 and later) by the text's language.
 */
type LineBreakWordStyle = 'none' | 'phrase' | 'auto';

/**
 * Font metrics, in dp from the baseline: `ascent` and `top` are negative (above the baseline),
 * `descent` and `bottom` positive.
 */
interface TextFontMetrics {
  readonly ascent: number;
  readonly descent: number;
  readonly top: number;
  readonly bottom: number;
  readonly leading: number;
}

interface TextView {
  /** How lines are broken. Defaults to `'simple'`. */
  breakStrategy: BreakStrategy;
  /** How often words are hyphenated at the end of a line. Defaults to `'none'`. */
  hyphenationFrequency: HyphenationFrequency;
  /** How lines are justified. Defaults to `'none'`. */
  justificationMode: JustificationMode;
  /** How strictly line breaks follow CJK rules. Defaults to `'none'`. Android 13 and later. */
  lineBreakStyle?: LineBreakStyle;
  /** Where Japanese and Korean lines break. Defaults to `'none'`. Android 13 and later. */
  lineBreakWordStyle?: LineBreakWordStyle;
  /**
   * The text's languages as BCP 47 tags (`'ja-JP'`, `'zh-Hant'`), in order of preference: they pick
   * the glyphs of characters shared by several languages and the hyphenation and line breaking
   * rules. `null` follows the system's languages. Reads back a frozen copy. An empty array throws a
   * `RangeError`. Defaults to `null`.
   */
  textLocales: readonly string[] | null;
  /** How many times a marquee (`ellipsize = 'marquee'`) scrolls; `Infinity` is forever. Defaults to `3`. */
  marqueeRepeatLimit: number;
  /** Stretches the glyphs horizontally: `1` is unchanged, `2` twice as wide. Defaults to `1`. */
  textScaleX: number;
  /**
   * Lines tall enough for scripts with tall glyphs (Thai, Arabic…). Defaults to `true` on Android 15
   * and later, `false` on 11–14. From Android 16 the system ignores `false`.
   */
  isElegantTextHeight: boolean;
  /** Lines grow so that glyphs from fallback fonts are not cut off. Defaults to `true`. */
  isFallbackLineSpacing: boolean;
  /** The width is measured from the glyphs' drawn bounds. Defaults to `true`. Android 15 and later. */
  useBoundsForWidth?: boolean;
  /** Moves the text right when the first glyph overhangs to the left. Defaults to `false`. Android 15 and later. */
  shiftDrawingOffsetForStartOverhang?: boolean;
  /**
   * Lines are at least as tall as the text's language usually needs. Defaults to `false` on
   * `TextView`, `true` on `EditText`. Android 15 and later.
   */
  isLocalePreferredLineHeightForMinimumUsed?: boolean;
  /** Lines are at least this tall. Reads back a frozen copy. Defaults to `null`. Android 15 and later. */
  minimumFontMetrics?: TextFontMetrics | null;
  /** Gaining focus selects all the text. Defaults to `false`. */
  selectAllOnFocus: boolean;
  /** The text cursor. `null` is the theme's. Defaults to `null`. */
  textCursorDrawable: Drawable | null;
  /** The handle under a single cursor. `null` is the theme's. Defaults to `null`. */
  textSelectHandle: Drawable | null;
  /** The handle at the start of a selection. `null` is the theme's. Defaults to `null`. */
  textSelectHandleLeft: Drawable | null;
  /** The handle at the end of a selection. `null` is the theme's. Defaults to `null`. */
  textSelectHandleRight: Drawable | null;
}

interface EditText {
  /**
   * The languages the keyboard should offer for this field, as BCP 47 tags, in order. `null` leaves
   * it to the keyboard. Reads back a frozen copy. An empty array throws a `RangeError`. Defaults to
   * `null`.
   */
  imeHintLocales: readonly string[] | null;
}
