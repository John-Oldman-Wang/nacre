// Fonts and images
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    INSETS_FIELDS,
    SIZE_FIELDS,
    defineNativeClass,
    has,
    nativeCallAsync,
    nativeCallObject,
    nativeClassCall,
    nativeClassCallValue,
    nativeGet,
    nativeGetObjectArray,
    nativeOnly,
    ownAll,
    structArg,
    toInsets,
    toNumber,
    toSize,
    toText,
  } = ctx;

  defineNativeClass('UIFont', class UIFont extends NSObject {
    constructor() { nativeOnly(new.target); }
    static systemFontOfSize(size, options) {
      const o = options || {};
      if (has(o, 'weight')) {
        return nativeClassCall('UIFont', 'systemFontOfSize:weight:',
                               [toNumber(size, 'size'), o.weight]);
      }
      return nativeClassCall('UIFont', 'systemFontOfSize:', [toNumber(size, 'size')]);
    }
    static boldSystemFontOfSize(size) {
      return nativeClassCall('UIFont', 'boldSystemFontOfSize:', [toNumber(size, 'size')]);
    }
    static italicSystemFontOfSize(size) {
      return nativeClassCall('UIFont', 'italicSystemFontOfSize:', [toNumber(size, 'size')]);
    }
    static monospacedSystemFontOfSize(size, options) {
      const o = options || {};
      return nativeClassCall('UIFont', 'monospacedSystemFontOfSize:weight:',
                             [toNumber(size, 'size'), has(o, 'weight') ? o.weight : 'regular']);
    }
    static monospacedDigitSystemFontOfSize(size, options) {
      const o = options || {};
      return nativeClassCall('UIFont', 'monospacedDigitSystemFontOfSize:weight:',
                             [toNumber(size, 'size'), has(o, 'weight') ? o.weight : 'regular']);
    }
    // The names of all available font families, and the names of the fonts in a family (to pass to
    // fontWithName).
    // The native side is in NacreBundle.mm: which fonts the bundle registers is the same concern as
    // reading things from the bundle
    static get familyNames() { return nativeClassCallValue('UIFont', 'familyNames', []); }
    static fontNamesForFamilyName(familyName) {
      return nativeClassCallValue('UIFont', 'fontNamesForFamilyName:', [toText(familyName)]);
    }
    static fontWithName(name, options) {
      const o = options || {};
      if (!(has(o, 'size'))) throw new TypeError('fontWithName needs { size }');
      return nativeClassCall('UIFont', 'fontWithName:size:',
                             [toText(name), toNumber(o.size, 'size')]);
    }
    // Dynamic Type: follows the system's text size setting
    static preferredFontForTextStyle(style) {
      return nativeClassCall('UIFont', 'preferredFontForTextStyle:', [style]);
    }
    get familyName() { return nativeGet(this, 'familyName'); }
    get fontName() { return nativeGet(this, 'fontName'); }
    get pointSize() { return nativeGet(this, 'pointSize'); }
    get ascender() { return nativeGet(this, 'ascender'); }
    get descender() { return nativeGet(this, 'descender'); }
    get capHeight() { return nativeGet(this, 'capHeight'); }
    get xHeight() { return nativeGet(this, 'xHeight'); }
    get lineHeight() { return nativeGet(this, 'lineHeight'); }
    get leading() { return nativeGet(this, 'leading'); }
  });

  // Images. Like UIFont they go through class methods and can't be `new`ed: all four ways of
  // getting an image are factory methods, and all of them may return null (name not found, file
  // unreadable, bytes undecodable); that is a legitimate answer, not an error.
  //
  // UIImage is **immutable**: changing the rendering mode or making a nine-slice image returns a
  // new image.
  function imageLoadOptions(options, allowScale, what) {
    if (options === undefined || options === null) {
      return { hasScale: false, scale: 1, hasMaxPixelSize: false, maxPixelSize: 0 };
    }
    if (typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(what + ' options must be an object');
    }
    const hasScale = allowScale && has(options, 'scale') && options.scale !== undefined;
    const scale = hasScale ? toNumber(options.scale, 'scale') : 1;
    const hasMaxPixelSize = has(options, 'maxPixelSize') && options.maxPixelSize !== undefined;
    let maxPixelSize = 0;
    if (hasMaxPixelSize) {
      if (typeof options.maxPixelSize !== 'number') {
        throw new TypeError('maxPixelSize must be a number');
      }
      if (!Number.isFinite(options.maxPixelSize) || options.maxPixelSize <= 0) {
        throw new RangeError('maxPixelSize must be a positive finite number');
      }
      maxPixelSize = options.maxPixelSize;
    }
    return { hasScale, scale, hasMaxPixelSize, maxPixelSize };
  }

  defineNativeClass('UIImage', class UIImage extends NSObject {
    constructor() { nativeOnly(new.target); }

    // Matches both the Asset Catalog and plain files in the bundle, and accepts subdirectory paths
    // ('assets/logo' works, but there is no recursive search). The system picks @2x/@3x for the
    // screen automatically.
    static imageNamed(name) {
      return nativeClassCall('UIImage', 'imageNamed:', [toText(name)]);
    }
    // SF Symbols: thousands of icons that add nothing to the bundle size
    static systemImageNamed(name) {
      return nativeClassCall('UIImage', 'systemImageNamed:', [toText(name)]);
    }
    // A full path; only real files, never the Asset Catalog
    static imageWithContentsOfFile(path, options) {
      const o = imageLoadOptions(options, false, 'imageWithContentsOfFile');
      if (o.hasMaxPixelSize) {
        return nativeClassCall('UIImage', 'imageWithContentsOfFile:maxPixelSize:',
                               [toText(path), o.maxPixelSize]);
      }
      return nativeClassCall('UIImage', 'imageWithContentsOfFile:', [toText(path)]);
    }
    // Takes a Blob: bytes from fetch become an image directly, never entering the V8 heap
    static imageWithData(blob, options) {
      const o = imageLoadOptions(options, true, 'imageWithData');
      if (o.hasMaxPixelSize) {
        return nativeClassCall('UIImage', 'imageWithData:scale:maxPixelSize:',
                               [blob, o.hasScale ? o.scale : null, o.maxPixelSize]);
      }
      if (o.hasScale) {
        return nativeClassCall('UIImage', 'imageWithData:scale:', [blob, o.scale]);
      }
      return nativeClassCall('UIImage', 'imageWithData:', [blob]);
    }

    // size is in **points**, not pixels. Pixels = size × scale
    get size() { return toSize(nativeGet(this, 'size')); }
    get scale() { return nativeGet(this, 'scale'); }
    get imageOrientation() { return nativeGet(this, 'imageOrientation'); }
    get isSymbolImage() { return nativeGet(this, 'isSymbolImage'); }
    get renderingMode() { return nativeGet(this, 'renderingMode'); }
    get capInsets() { return toInsets(nativeGet(this, 'capInsets')); }
    get resizingMode() { return nativeGet(this, 'resizingMode'); }
    get alignmentRectInsets() {
      return toInsets(nativeGet(this, 'alignmentRectInsets'));
    }
    // Duration of one run of an animated image (multi-frame GIF / APNG / WebP), in seconds. 0 for a
    // static image
    get duration() { return nativeGet(this, 'duration'); }
    // Each frame of an animated image. null for a static image.
    //
    // The frames are facts read from the file; the image itself is still the first frame, which is
    // what shows wherever animated images aren't played (buttons, tab bars). Only UIImageView.image
    // plays them
    get images() {
      const frames = nativeGetObjectArray(this, 'images');
      return frames.length === 0 ? null : ownAll(this, 'images', frames);
    }
    // How long each frame shows, in seconds; the same count as images. null for a static image.
    // UIKit's UIImage has no such member (it only has a total duration); we read it from the file
    get frameDurations() { return nativeGet(this, 'frameDurations'); }
    // How many times it plays in total; Infinity plays forever. null for a static image.
    // Can be assigned directly to an animation's repeatCount. On the bridge Infinity is a string
    // (JSON has none)
    get loopCount() {
      const count = nativeGet(this, 'loopCount');
      return count === 'infinity' ? Infinity : count;
    }

    // Nine-slice: the four edges don't stretch, only the middle does. The right way to fill a large
    // container with a small image: scaling the image up just blurs it, this doesn't.
    resizableImage(options) {
      const o = options || {};
      if (!(has(o, 'withCapInsets'))) {
        throw new TypeError('resizableImage needs { withCapInsets }');
      }
      const insets = structArg(o.withCapInsets, INSETS_FIELDS, 'withCapInsets');
      if (has(o, 'resizingMode')) {
        return nativeCallObject(this, 'resizableImageWithCapInsets:resizingMode:',
                                [insets, o.resizingMode]);
      }
      return nativeCallObject(this, 'resizableImageWithCapInsets:', [insets]);
    }
    imageWithRenderingMode(mode) {
      return nativeCallObject(this, 'imageWithRenderingMode:', [mode]);
    }

    // Decoding happens at draw time by default, i.e. on the main thread. These two move decoding to
    // the background and hand back a ready image when done. JS already competes for main-thread
    // time, so large images should go this way.
    prepareForDisplay() {
      return nativeCallAsync(this, 'prepareForDisplay', []);
    }
    prepareThumbnail(size) {
      return nativeCallAsync(this, 'prepareThumbnailOfSize:',
                             [structArg(size, SIZE_FIELDS, 'prepareThumbnail')]);
    }
    pngData() {
      return nativeCallObject(this, 'pngData', []);
    }
    jpegData(options) {
      const o = options == null ? {} : options;
      let quality = 1.0;
      if (has(o, 'compressionQuality') && o.compressionQuality !== undefined) {
        if (typeof o.compressionQuality !== 'number') {
          throw new TypeError('compressionQuality must be a number');
        }
        quality = o.compressionQuality;
        if (!Number.isFinite(quality) || quality < 0 || quality > 1) {
          throw new RangeError('compressionQuality must be between 0 and 1');
        }
      }
      return nativeCallObject(this, 'jpegData:', [quality]);
    }
  });

  // A view that receives touches and translates them into "control events". Buttons, switches,
  // sliders and text fields are all subclasses.
  //
  // Of iOS's four event mechanisms it is the only one that is **registered directly**: it doesn't
  // go through the responder chain and isn't affected by gesture preemption, so it is the closest
  // to addEventListener. The other three are hit-testing, the responder chain and gesture
  // recognizers.

})
