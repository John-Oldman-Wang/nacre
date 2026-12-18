// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Colors, fonts, images. All three are immutable value objects; derivation methods return new
// objects.

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

/**
 * A color. Cannot be constructed directly; get one from the class properties.
 *
 * Immutable: all properties are readonly and derivation methods return new objects, so objects
 * you read need no defensive copying. But immutable is not the same as fixed: a semantic color
 * holds a UITraitCollection → UIColor function that is evaluated only when drawing, so the same
 * UIColor can be different colors in different views.
 *
 * The same constant returns the same JS object every time
 * (UIColor.labelColor === UIColor.labelColor).
 */
/**
 * The forms a color can be written in. Always reads back as a `string`.
 *
 * - `'#f00'` / `'#ff0000'` / `'#ff000080'` / `'#f00a'`
 * - `'rgb(255, 0, 0)'` / `'rgb(255 0 0)'` / `'rgba(255,0,0,.5)'` / `'rgb(255 0 0 / 50%)'`
 * - `'light-dark(#fff, #000)'`: follows dark and light mode
 * - `'systemBackground'` / `'label'` / `'white'`: one of the 51 color names (fixed colors and
 *   semantic colors), listed under "Color names you can use" in the `UIColor` reference
 * - `'asset(BrandBlue)'`: a color configured in the Asset Catalog (supports high contrast and
 *   other variants)
 * - `'native(7)'`: a code given when reading, meaning this color cannot be written in the
 *   general syntax. Assigning it back works
 * - A `UIColor` object: the low-level escape hatch
 *
 * **Invalid values do not throw**: a warning is logged and the old value is kept.
 */
type ColorValue = string | UIColor;

declare class UIColor extends NSObject {
  private constructor();

  // UIColor.h: basic colors. Fixed RGB, does not change with appearance
  static readonly blackColor: UIColor;
  static readonly darkGrayColor: UIColor;
  static readonly lightGrayColor: UIColor;
  static readonly whiteColor: UIColor;
  static readonly grayColor: UIColor;
  static readonly redColor: UIColor;
  static readonly greenColor: UIColor;
  static readonly blueColor: UIColor;
  static readonly cyanColor: UIColor;
  static readonly yellowColor: UIColor;
  static readonly magentaColor: UIColor;
  static readonly orangeColor: UIColor;
  static readonly purpleColor: UIColor;
  static readonly brownColor: UIColor;
  static readonly clearColor: UIColor;

  // UIInterface.h: system colors. Brand colors tuned by Apple, with a different set of values in
  // dark mode
  static readonly systemRedColor: UIColor;
  static readonly systemGreenColor: UIColor;
  static readonly systemBlueColor: UIColor;
  static readonly systemOrangeColor: UIColor;
  static readonly systemYellowColor: UIColor;
  static readonly systemPinkColor: UIColor;
  static readonly systemPurpleColor: UIColor;
  static readonly systemTealColor: UIColor;
  static readonly systemIndigoColor: UIColor;
  static readonly systemBrownColor: UIColor;
  static readonly systemMintColor: UIColor;
  static readonly systemCyanColor: UIColor;
  static readonly systemGrayColor: UIColor;
  // Five levels of gray; from 2 to 6 they get closer to the background color: lighter and
  // lighter in light mode, darker and darker in dark mode (Apple's definition)
  static readonly systemGray2Color: UIColor;
  static readonly systemGray3Color: UIColor;
  static readonly systemGray4Color: UIColor;
  static readonly systemGray5Color: UIColor;
  static readonly systemGray6Color: UIColor;

  // UIInterface.h: semantic colors. Named by purpose and resolved against the appearance at
  // draw time
  static readonly labelColor: UIColor;
  static readonly secondaryLabelColor: UIColor;
  static readonly tertiaryLabelColor: UIColor;
  static readonly quaternaryLabelColor: UIColor;
  static readonly placeholderTextColor: UIColor;
  static readonly separatorColor: UIColor;
  static readonly opaqueSeparatorColor: UIColor;
  static readonly linkColor: UIColor;
  static readonly systemBackgroundColor: UIColor;
  static readonly secondarySystemBackgroundColor: UIColor;
  static readonly tertiarySystemBackgroundColor: UIColor;
  // Background colors for the grouped list style: the page is light gray, the groups on it
  // are white
  static readonly systemGroupedBackgroundColor: UIColor;
  static readonly secondarySystemGroupedBackgroundColor: UIColor;
  static readonly tertiarySystemGroupedBackgroundColor: UIColor;
  // Fill colors: translucent, for small backgrounds (text fields, switch tracks)
  static readonly systemFillColor: UIColor;
  static readonly secondarySystemFillColor: UIColor;
  static readonly tertiarySystemFillColor: UIColor;
  static readonly quaternarySystemFillColor: UIColor;
}

// ---------------------------------------------------------------------------
// Fonts
// ---------------------------------------------------------------------------

/** A font. Cannot be constructed directly; use the class methods. */
declare class UIFont extends NSObject {
  private constructor();

  static systemFontOfSize(size: number, options?: { weight?: UIFontWeight }): UIFont;
  static boldSystemFontOfSize(size: number): UIFont;
  static italicSystemFontOfSize(size: number): UIFont;
  static monospacedSystemFontOfSize(
    size: number,
    options?: { weight?: UIFontWeight },
  ): UIFont;
  static monospacedDigitSystemFontOfSize(
    size: number,
    options?: { weight?: UIFontWeight },
  ): UIFont;
  /**
   * Returns null when the system has no font with this name: that is a valid answer, not an error.
   */
  static fontWithName(name: string, options: { size: number }): UIFont | null;
  /**
   * The names of all available font families: the system's, plus those registered in the app
   * bundle. Each read returns a new array.
   */
  static readonly familyNames: readonly string[];
  /**
   * The names of the fonts in a font family, which can be passed to `fontWithName`. An empty array
   * for an unknown family.
   */
  static fontNamesForFamilyName(familyName: string): string[];
  /** Dynamic Type: follows the system's "Text Size" setting. */
  static preferredFontForTextStyle(style: UIFontTextStyle): UIFont;

  readonly familyName: string;
  /** The specific font name, such as '.SFUI-Bold'. */
  readonly fontName: string;
  readonly pointSize: number;
  readonly ascender: number;
  readonly descender: number;
  readonly capHeight: number;
  readonly xHeight: number;
  readonly lineHeight: number;
  readonly leading: number;
}

// ---------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------

/**
 * An image. Cannot be constructed directly; use the class methods: all four ways of getting an
 * image are factory methods.
 *
 * **Any of them may return null**: the name does not exist, the file cannot be read, the bytes
 * cannot be decoded. That is a valid answer, not an error.
 *
 * `UIImage` is immutable: changing the rendering mode or making a nine-slice image returns a new
 * image.
 */
declare class UIImage extends NSObject {
  private constructor();

  /**
   * Finds both Asset Catalog entries and plain files in the bundle, and accepts subdirectory paths
   * (`'assets/logo'` works, but there is no recursive search). The system picks `@2x` / `@3x`
   * automatically for the screen.
   *
   * Note: an image in the Asset Catalog is no longer a "file" after compilation; it can only be
   * fetched by this name, `imageWithContentsOfFile` cannot read it, and its bytes cannot be
   * obtained.
   */
  static imageNamed(name: string): UIImage | null;
  /** SF Symbols: thousands of icons that take no space in the app bundle. */
  static systemImageNamed(name: string): UIImage | null;
  /**
   * A full path; only real files, never the Asset Catalog.
   *
   * When `options.maxPixelSize` is given, decodes downsampled so the longest edge is at most
   * `maxPixelSize` pixels (preserving animated frames for GIF / APNG / animated WebP).
   */
  static imageWithContentsOfFile(
    path: string,
    options?: { maxPixelSize?: number },
  ): UIImage | null;
  /**
   * Takes a Blob: bytes from fetch become an image directly, never entering the V8 heap.
   *
   * `options.scale` sets the points-to-pixels scale (defaults to `1`). When `options.maxPixelSize`
   * is given, decodes downsampled so the longest edge is at most `maxPixelSize` pixels (preserving
   * animated frames for GIF / APNG / animated WebP).
   */
  static imageWithData(
    blob: Blob,
    options?: { scale?: number; maxPixelSize?: number },
  ): UIImage | null;

  /** In **points**, not pixels. Pixels = `size` × `scale`. */
  readonly size: CGSize;
  readonly scale: number;
  readonly imageOrientation: UIImageOrientation;
  readonly isSymbolImage: boolean;
  readonly renderingMode: UIImageRenderingMode;
  /** The four edges of a nine-slice image that are not stretched; all 0 for a plain image. */
  readonly capInsets: UIEdgeInsets;
  readonly resizingMode: UIImageResizingMode;
  readonly alignmentRectInsets: UIEdgeInsets;
  /**
   * How long an animated image (multi-frame GIF / APNG / WebP) takes to play once, in seconds; 0
   * for a still image.
   */
  readonly duration: number;
  /**
   * Each frame of an animated image; `null` for a still image.
   *
   * The image itself is still the first frame. Only `UIImageView.image` plays an animated image;
   * anywhere else it is handed to (buttons, the tab bar) shows the first frame.
   */
  readonly images: UIImage[] | null;
  /**
   * How long each frame is shown, in seconds, with as many entries as `images`; `null` for a still
   * image.
   * Durations in the file that are too short (such as 0.01 seconds) read as 0.1.
   */
  readonly frameDurations: number[] | null;
  /**
   * How many times to play in total; `Infinity` plays forever; `null` for a still image.
   * Can be assigned directly to an animation's `repeatCount`.
   */
  readonly loopCount: number | null;

  /**
   * Nine-slice: the four edges are not stretched, only the middle. **The right way to fill a
   * large container with a small image**: scaling the whole image up only blurs it; this does
   * not.
   */
  resizableImage(options: {
    withCapInsets: UIEdgeInsetsLike;
    resizingMode?: UIImageResizingMode;
  }): UIImage;
  imageWithRenderingMode(mode: UIImageRenderingMode): UIImage;

  /**
   * Decoding happens **at draw time** by default, i.e. on the main thread. These two move
   * decoding to the background and hand back a prepared image when done. JS already competes for
   * time on the main thread, so large images should take this path.
   *
   * Both fulfill with `null` if preparation fails (for example, corrupt or unsupported image data);
   * fall back to using the original image in that case.
   */
  prepareForDisplay(): Promise<UIImage | null>;
  /**
   * Decodes a thumbnail scaled to `size` (in points) in the background. On animated images, all
   * frames are downsampled and `frameDurations`, `duration`, and `loopCount` are preserved;
   * fulfills with `null` if `size` is invalid (`width <= 0` or `height <= 0`) or decoding fails.
   */
  prepareThumbnail(size: CGSizeLike): Promise<UIImage | null>;

  /**
   * Encode this image as PNG bytes in a `Blob` (`type: 'image/png'`), keeping bytes out of the V8
   * heap. Returns `null` if the image cannot be represented as PNG.
   */
  pngData(): Blob | null;
  /**
   * Encode this image as JPEG bytes in a `Blob` (`type: 'image/jpeg'`), keeping bytes out of the V8
   * heap. Returns `null` if the image cannot be represented as JPEG.
   *
   * `compressionQuality` defaults to `1.0` and must be in `[0, 1]` (otherwise `RangeError`).
   */
  jpegData(options?: { compressionQuality?: number }): Blob | null;
}
