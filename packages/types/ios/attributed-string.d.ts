// Attributed strings: NSAttributedString / NSMutableAttributedString, paragraph styles
// NSParagraphStyle / NSMutableParagraphStyle, the NSShadow shadow, NSTextAttachment for inline
// images, and the places that display attributed strings (members on UILabel, UITextField,
// UITextView and UIButton, added at the end of the file through declaration merging).
//
// Attributed string = a piece of text + a set of attributes on each run (font, color,
// underline…). Ranges are always NSRange in UTF-16 code units, the same units as JS string
// indices.

/**
 * Attribute names. They correspond to ObjC's `NS…AttributeName` constants with the wrapping
 * removed and the first letter lowercased: `NSForegroundColorAttributeName` →
 * `'foregroundColor'`.
 */
type NSAttributedStringKey =
  | 'font' | 'paragraphStyle' | 'foregroundColor' | 'backgroundColor'
  | 'ligature' | 'kern' | 'tracking' | 'strikethroughStyle' | 'underlineStyle'
  | 'strokeColor' | 'strokeWidth' | 'shadow' | 'attachment' | 'link'
  | 'baselineOffset' | 'underlineColor' | 'strikethroughColor';

/**
 * How underlines and strikethroughs are drawn, written as an array with at most one choice from
 * each of three groups:
 *
 * - Line style: `'single'` (one thin line), `'thick'` (one thick line), `'double'` (two thin
 *   lines)
 * - Pattern: `'patternDot'`, `'patternDash'`, `'patternDashDot'`,
 *   `'patternDashDotDot'`; solid when omitted
 * - `'byWord'`: drawn only under words, not under spaces
 *
 * An empty array `[]` means no line.
 */
type NSUnderlineStyle =
  | 'single' | 'thick' | 'double'
  | 'patternDot' | 'patternDash' | 'patternDashDot' | 'patternDashDotDot'
  | 'byWord';

/**
 * Options for measuring size.
 *
 * - `'usesLineFragmentOrigin'`: lay out as multiple lines. **Measuring multi-line text requires
 *   it**; without it the text is measured as one line
 * - `'usesFontLeading'`: line height includes the font's own leading
 * - `'usesDeviceMetrics'`: measure the area the glyphs actually cover, not the typographic
 *   bounds
 * - `'truncatesLastVisibleLine'`: when the text does not fit, measure the last line as truncated
 */
type NSStringDrawingOptions =
  | 'usesLineFragmentOrigin' | 'usesFontLeading' | 'usesDeviceMetrics'
  | 'truncatesLastVisibleLine';

/**
 * Which side a paragraph starts from.
 *
 * - `'natural'`: decided from the text itself (the default)
 * - `'leftToRight'` / `'rightToLeft'`: a fixed direction
 */
type NSWritingDirection = 'natural' | 'leftToRight' | 'rightToLeft';

/**
 * A set of attributes **as read**. Keys that are absent do not appear. Colors are strings, as
 * everywhere else colors are read.
 */
interface NSAttributedStringAttributes {
  /** The font. Without it the system uses 12 pt Helvetica. */
  font?: UIFont;
  /**
   * Paragraph style: alignment, line spacing, indents. What you read is a copy made when it was
   * written.
   */
  paragraphStyle?: NSParagraphStyle;
  /** Text color. Black when absent. */
  foregroundColor?: string;
  /** The background color behind the text. No background when absent. */
  backgroundColor?: string;
  /** Ligatures. `1` uses the font's default ligatures (the default), `0` uses none. */
  ligature?: number;
  /**
   * Kerning, in pt. Positive spreads letters apart, negative tightens them. `0` turns off the
   * font's own kerning.
   */
  kern?: number;
  /**
   * Letter spacing, in pt. Unlike `kern`, it also turns off ligatures that would be pulled apart.
   */
  tracking?: number;
  /** Strikethrough. */
  strikethroughStyle?: NSUnderlineStyle[];
  /** Underline. */
  underlineStyle?: NSUnderlineStyle[];
  /** Stroke color. Same as the text color when absent. */
  strokeColor?: string;
  /**
   * Stroke width, as a percentage of the font size. `0` means no stroke; positive values stroke
   * without filling (outlined text); negative values both stroke and fill. Outlined text
   * commonly uses `3`.
   */
  strokeWidth?: number;
  /** The text shadow. What you read is a copy made when it was written. */
  shadow?: NSShadow;
  /** The attachment (image) shown in place of this character. */
  attachment?: NSTextAttachment;
  /** The link's address. */
  link?: string;
  /** How far to raise the text from the baseline, in pt. Negative lowers it. */
  baselineOffset?: number;
  /** Underline color. Same as the text color when absent. */
  underlineColor?: string;
  /** Strikethrough color. Same as the text color when absent. */
  strikethroughColor?: string;
}

/**
 * A set of attributes **as written**. Somewhat wider than what is read: colors also accept
 * `UIColor`, and `link` also accepts `URL`.
 *
 * - A key whose value is `undefined` is treated as absent
 * - An unknown key throws `TypeError`, and the error lists all usable keys
 * - An invalid color (an unrecognized string) does not throw: a warning is logged and that key
 *   has no effect
 * - Font, paragraph style, shadow and attachment must be the matching classes, otherwise they
 *   throw `TypeError`
 */
interface NSAttributedStringAttributesInit {
  font?: UIFont;
  paragraphStyle?: NSParagraphStyle;
  foregroundColor?: ColorValue;
  backgroundColor?: ColorValue;
  ligature?: number;
  kern?: number;
  tracking?: number;
  strikethroughStyle?: readonly NSUnderlineStyle[];
  underlineStyle?: readonly NSUnderlineStyle[];
  strokeColor?: ColorValue;
  strokeWidth?: number;
  shadow?: NSShadow;
  attachment?: NSTextAttachment;
  link?: string | URL;
  baselineOffset?: number;
  underlineColor?: ColorValue;
  strikethroughColor?: ColorValue;
}

/**
 * Paragraph style: alignment, line spacing, paragraph spacing, indents, line breaking. Put into
 * an attributed string as the `paragraphStyle` attribute, it applies to every paragraph it
 * covers.
 *
 * All properties of this class are read-only. To change them, create an
 * `NSMutableParagraphStyle` or call `mutableCopy()`.
 */
declare class NSParagraphStyle extends NSObject {
  /** Creates the default style, equal in value to `NSParagraphStyle.defaultParagraphStyle`. */
  constructor();
  /** The system's default paragraph style. */
  static readonly defaultParagraphStyle: NSParagraphStyle;

  /** Alignment. Defaults to `'natural'`. */
  readonly alignment: NSTextAlignment;
  /** Extra space added between lines, in pt. Defaults to `0`. */
  readonly lineSpacing: number;
  /** Space after the end of this paragraph, in pt. Defaults to `0`. */
  readonly paragraphSpacing: number;
  /** Space before the start of this paragraph, in pt. Defaults to `0`. */
  readonly paragraphSpacingBefore: number;
  /** Left indent of the first line, in pt. Defaults to `0`. */
  readonly firstLineHeadIndent: number;
  /** Left indent of every line except the first, in pt. Defaults to `0`. */
  readonly headIndent: number;
  /**
   * The right edge of lines, in pt. Positive values are measured from the left; `0` or negative
   * values from the right (`-16` leaves 16 pt on the right). Defaults to `0`.
   */
  readonly tailIndent: number;
  /** What to do when a line does not fit. Defaults to `'byWordWrapping'`. */
  readonly lineBreakMode: NSLineBreakMode;
  /** Minimum line height, in pt. Defaults to `0`: no limit. */
  readonly minimumLineHeight: number;
  /** Maximum line height, in pt. Defaults to `0`: no limit. */
  readonly maximumLineHeight: number;
  /**
   * Line height as a multiple of the font's natural line height. Defaults to `0`, meaning no
   * adjustment.
   */
  readonly lineHeightMultiple: number;
  /** Which side this paragraph starts from. Defaults to `'natural'`. */
  readonly baseWritingDirection: NSWritingDirection;
  /**
   * How eagerly words are hyphenated, 0 to 1. `0` never hyphenates (the default), `1` hyphenates as
   * much as possible.
   */
  readonly hyphenationFactor: number;
  /** Default interval between tab stops, in pt. Defaults to `0`. */
  readonly defaultTabInterval: number;
  /**
   * Whether the system may tighten letter spacing a little before truncating text. The header gives
   * `false` as the default.
   */
  readonly allowsDefaultTighteningForTruncation: boolean;

  /** A mutable copy with the same property values. */
  mutableCopy(): NSMutableParagraphStyle;
  /** An immutable copy with the same property values. */
  copy(): NSParagraphStyle;
}

/**
 * A paragraph style that can be changed.
 *
 * ```js
 * const style = new NSMutableParagraphStyle();
 * style.alignment = 'center';
 * style.lineSpacing = 6;
 * const text = new NSAttributedString('First line\nSecond line', { paragraphStyle: style });
 * ```
 *
 * The attributed string receives **a copy taken at that moment**: changing `style` afterwards
 * does not change attributed strings already created.
 */
declare class NSMutableParagraphStyle extends NSParagraphStyle {
  constructor();
  alignment: NSTextAlignment;
  lineSpacing: number;
  paragraphSpacing: number;
  paragraphSpacingBefore: number;
  firstLineHeadIndent: number;
  headIndent: number;
  tailIndent: number;
  lineBreakMode: NSLineBreakMode;
  minimumLineHeight: number;
  maximumLineHeight: number;
  lineHeightMultiple: number;
  baseWritingDirection: NSWritingDirection;
  hyphenationFactor: number;
  defaultTabInterval: number;
  allowsDefaultTighteningForTruncation: boolean;
  /** Copies every property value from another paragraph style. */
  setParagraphStyle(style: NSParagraphStyle): void;
}

/**
 * A text shadow. Put into an attributed string as the `shadow` attribute.
 *
 * The attributed string receives **a copy taken at that moment**: changing this object
 * afterwards does not change attributed strings already created.
 */
declare class NSShadow extends NSObject {
  constructor();
  /**
   * How far the shadow is offset from the text, in pt. Positive `height` is downward. Defaults to
   * `(0, 0)`.
   */
  get shadowOffset(): CGSize;
  set shadowOffset(value: CGSize | { width: number; height: number });
  /** Blur radius, in pt. `0` is a sharp-edged shadow. Defaults to `0`. */
  shadowBlurRadius: number;
  /**
   * Shadow color. Defaults to black at one-third opacity; after writing `null` no shadow is
   * drawn. An invalid color does not throw: a warning is logged and the old value is kept.
   */
  get shadowColor(): string | null;
  set shadowColor(value: ColorValue | null);
}

/**
 * An attachment in an attributed string: an image shown in place of one character.
 *
 * ```js
 * const attachment = NSTextAttachment.textAttachmentWithImage(UIImage.systemImageNamed('star.fill'));
 * const text = NSAttributedString.attributedStringWithAttachment(attachment);
 * ```
 */
declare class NSTextAttachment extends NSObject {
  constructor();
  /** Creates an attachment that shows this image. */
  static textAttachmentWithImage(image: UIImage): NSTextAttachment;
  /** The image shown. */
  image: UIImage | null;
  /**
   * Where the image is drawn and how big, in pt. The origin is on the text's baseline; negative
   * `y` moves it down. Defaults to all `0`, meaning the image's own size with its bottom edge on
   * the baseline.
   */
  get bounds(): CGRect;
  set bounds(value: CGRect | { x: number; y: number; width: number; height: number });
}

/**
 * An attributed string: a piece of text plus a set of attributes on each run. It cannot change
 * after creation; to change it, use `NSMutableAttributedString`.
 *
 * ```js
 * const text = new NSAttributedString('Important', {
 *   font: UIFont.boldSystemFontOfSize(17),
 *   foregroundColor: 'systemRed',
 * });
 * label.attributedText = text;
 * ```
 */
declare class NSAttributedString extends NSObject {
  /** An attributed string with no text. */
  constructor();
  /**
   * The whole text uses one set of attributes. `string` is converted as a string; `null` /
   * `undefined` give an empty string.
   */
  constructor(string: string, attributes?: NSAttributedStringAttributesInit | null);
  /** Copies another attributed string. */
  constructor(attributedString: NSAttributedString);

  /**
   * An attributed string holding just one attachment: a placeholder character carrying the
   * `attachment` attribute.
   */
  static attributedStringWithAttachment(
    attachment: NSTextAttachment,
    options?: { attributes?: NSAttributedStringAttributesInit | null },
  ): NSAttributedString;

  /** The text without attributes. The character `￼` stands where each attachment is. */
  readonly string: string;
  /** The length, in UTF-16 code units; equal to `string.length`. */
  readonly length: number;

  /** All attributes on code unit `index`. An out-of-range `index` throws `TypeError`. */
  attributesAtIndex(index: number): NSAttributedStringAttributes;
  /** The value of one attribute on code unit `atIndex`; `null` when absent. */
  attribute<K extends NSAttributedStringKey>(
    name: K,
    options: { atIndex: number },
  ): NonNullable<NSAttributedStringAttributes[K]> | null;
  /**
   * Splits the text in `range` into runs whose attributes are the same and calls `callback`
   * once per run, front to back. `callback` runs synchronously on the spot; by the time this
   * method returns, every call has been made. There is no way to stop partway; it walks the
   * content as it was at the moment of the call.
   */
  enumerateAttributesInRange(
    range: NSRangeLike,
    callback: (attributes: NSAttributedStringAttributes, range: NSRange) => void,
  ): void;
  /** Extracts a range, with its attributes. Out of range throws `TypeError`. */
  attributedSubstringFromRange(range: NSRangeLike): NSAttributedString;
  /** `true` only when the text and the attributes at every position are the same. */
  isEqualToAttributedString(other: NSAttributedString): boolean;
  /** Whether `range` contains an attachment. */
  containsAttachmentsInRange(range: NSRangeLike): boolean;

  /** The size needed to lay it out on one line, in pt. */
  size(): CGSize;
  /**
   * The size needed to lay it out within `size`, in pt. To measure multi-line text, `options`
   * must include `'usesLineFragmentOrigin'`; for an unbounded direction pass a very large number
   * (`Number.MAX_VALUE`). The result has fractions; round up when using it as a view size.
   */
  boundingRectWithSize(
    size: CGSize | { width: number; height: number },
    options?: { options?: readonly NSStringDrawingOptions[] },
  ): CGRect;

  /** An immutable copy with the same content. */
  copy(): NSAttributedString;
  /** A mutable copy with the same content. */
  mutableCopy(): NSMutableAttributedString;
}

/**
 * An attributed string that can be changed: add attributes to a range, append, replace text.
 *
 * ```js
 * const text = new NSMutableAttributedString('Total ¥128.00');
 * text.addAttribute('foregroundColor', { value: 'systemRed', range: new NSRange(6, 7) });
 * label.attributedText = text;
 * ```
 *
 * A view takes the content as of the assignment. Changing this object afterwards does not
 * change what the view shows; assign it again.
 */
declare class NSMutableAttributedString extends NSAttributedString {
  constructor();
  constructor(string: string, attributes?: NSAttributedStringAttributesInit | null);
  constructor(attributedString: NSAttributedString);

  /**
   * Replaces the text in `range`; give exactly one of `withString` or `withAttributedString`.
   * When replacing with a string, the new text takes the attributes of the first character of
   * the replaced range (of the preceding character when `range` has length 0).
   */
  replaceCharactersInRange(
    range: NSRangeLike,
    options: { withString: string } | { withAttributedString: NSAttributedString },
  ): void;
  /**
   * **Replaces** the attributes in `range` with this set entirely; other attributes there are
   * removed.
   */
  setAttributes(
    attributes: NSAttributedStringAttributesInit | null,
    options: { range: NSRangeLike },
  ): void;
  /**
   * Adds one attribute to `range`, overwriting one with the same name and leaving the others alone.
   */
  addAttribute<K extends NSAttributedStringKey>(
    name: K,
    options: { value: NonNullable<NSAttributedStringAttributesInit[K]>; range: NSRangeLike },
  ): void;
  /**
   * Adds a set of attributes to `range`, overwriting those with the same names and leaving the
   * others alone.
   */
  addAttributes(
    attributes: NSAttributedStringAttributesInit,
    options: { range: NSRangeLike },
  ): void;
  /** Removes an attribute from `range`. No error if it was not there. */
  removeAttribute(name: NSAttributedStringKey, options: { range: NSRangeLike }): void;
  /** Appends to the end. */
  appendAttributedString(attributedString: NSAttributedString): void;
  /** Inserts before code unit `atIndex`. `atIndex` equal to the length appends to the end. */
  insertAttributedString(
    attributedString: NSAttributedString,
    options: { atIndex: number },
  ): void;
  /** Deletes the text in `range`. */
  deleteCharactersInRange(range: NSRangeLike): void;
  /** Replaces the entire content with another attributed string's content. */
  setAttributedString(attributedString: NSAttributedString): void;
}

// ---- Where attributed strings are displayed ----
// This domain adds these members to existing classes from its own file, so they are written here
// through declaration merging.

interface UILabel {
  /**
   * Styled text. Once set, `text` reads back its plain text. Writing `text` afterwards changes
   * the text but **keeps the existing styles** (an underline stays), unlike text fields and text
   * views. `null` when there is no content.
   *
   * What you read is a snapshot and may be a different object each time; compare contents with
   * `isEqualToAttributedString()`.
   */
  attributedText: NSAttributedString | null;
}

interface UITextField {
  /**
   * Styled content. Once set, `text` reads back its plain text; writing `text` afterwards changes
   * the text accordingly. What you read is a snapshot; compare contents with
   * `isEqualToAttributedString()`.
   */
  attributedText: NSAttributedString | null;
  /** Styled placeholder text. Once set, `placeholder` reads back its plain text. */
  attributedPlaceholder: NSAttributedString | null;
}

interface UITextView {
  /**
   * Styled content. What you read is a snapshot. Once set, `text` reads back its plain text;
   * writing `text` afterwards replaces the existing styles. Writing `null` clears it. Writing it
   * from code does not dispatch `input`.
   */
  attributedText: NSAttributedString | null;
}

interface UIButton {
  /**
   * Sets a styled title per state. Once set for a state, that state no longer shows the text
   * from `setTitle()`, and the color from `setTitleColor()` has no effect. Writing `null` removes
   * it and the state goes back to using the `normal` one.
   */
  setAttributedTitle(
    title: NSAttributedString | null,
    options: { forState: readonly UIControlStateName[] },
  ): void;
  /**
   * The styled title used for this state. A state without its own returns the `normal` one, as
   * `titleForState()` does; `null` when `normal` is not set either. Only single states are
   * accepted.
   */
  attributedTitleForState(state: UIControlStateName): NSAttributedString | null;
  /** The styled title actually shown in the current state; `null` when there is none. */
  readonly currentAttributedTitle: NSAttributedString | null;
}
