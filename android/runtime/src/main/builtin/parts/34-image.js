// Images: ImageDecoder (sources, reading the header, decoding to a Bitmap or Drawable), Bitmap,
// BitmapDrawable, AnimatedImageDrawable (animated images), ImageView.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Decoding always happens in the background and returns a Promise (Java's decodeBitmap is
// synchronous, and decoding a large image on the main thread stalls it). In Java, how to decode is
// set in a callback (OnHeaderDecodedListener); JS does not implement Java interfaces, so it
// becomes an object in the second argument, whose keys are those set… methods minus set. To know
// the image size before deciding how to decode, use decodeHeader (not in Java; added). BitmapFactory
// is not bound: everything it can do, ImageDecoder can do.
//
// The native side is ImageDomain.kt in android/runtime. Units are pixels.
(function (ctx) {
  'use strict';

  const {
    Drawable,
    colorArgument,
    colorText,
    constructNative,
    define,
    defineNativeClass,
    describeValue,
    kHandle,
    kSubscribe,
    nativeCall,
    nativeCallAsync,
    nativeCallObject,
    nativeClassCallValue,
    nativeGet,
    nativeSet,
    own,
    requireInstance,
    subscribeNative,
    toInteger,
    toText,
  } = ctx;
  // Defined in 10-view.js and core's 23-fetch.js, attached to the global object
  const { View, Blob } = globalThis;

  // ---- Helpers ----

  function requireArgs(args, count, what) {
    if (args.length < count) {
      throw new TypeError("Failed to execute '" + what + "': " + count + ' argument' +
                          (count > 1 ? 's' : '') + ' required, but only ' + args.length + ' present.');
    }
  }
  // Adds members to a class: accessors { name: [get, set] }, methods { name: fn }. Like class
  // syntax, non-enumerable
  function addAccessors(proto, accessors) {
    for (const [name, [get, set]] of Object.entries(accessors)) {
      Object.defineProperty(proto, name, { get, set, enumerable: false, configurable: true });
    }
  }
  const readOnly = (name) => [function () { return nativeGet(this, name); }, undefined];
  const integerProp = (name) => [
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, toInteger(v, name)); },
  ];
  const booleanProp = (name) => [
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, Boolean(v)); },
  ];
  const enumProp = (name) => [
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, toText(v)); },
  ];
  // A nullable integer: null means "not set / unlimited"
  const nullableIntegerProp = (name) => [
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, v === null ? null : toInteger(v, name)); },
  ];
  // A nullable enum: null means "none"
  const nullableEnumProp = (name) => [
    function () { return nativeGet(this, name); },
    function (v) { nativeSet(this, name, v === null ? null : toText(v)); },
  ];

  // A nested class (ImageDecoder.Source): defineNativeClass puts it on the global object (with a
  // dotted name); remove it there and attach it as a static member instead. Same as the layout
  // group's ViewGroup.LayoutParams
  function defineNested(Outer, name, cls) {
    const full = Outer.name + '.' + name;
    defineNativeClass(full, cls);
    delete globalThis[full];
    define(Outer, name, cls);
  }

  // Things only the runtime itself can create: the constructor recognizes this token
  const kFactory = Symbol('image');

  // ---- ImageDecoder ----

  class ImageDecoder {
    constructor() {
      throw new TypeError('Illegal constructor: ImageDecoder cannot be constructed; ' +
                          'use ImageDecoder.createSource() and ImageDecoder.decodeBitmap()');
    }

    // Where the image comes from: a Blob, an ArrayBuffer, a typed array (copied into a Blob), or a
    // path in the project's assets/. The same source can be decoded many times. A path is only opened
    // at decode time, so a missing file is rejected at decode time
    static createSource(input) {
      requireArgs(arguments, 1, 'createSource');
      let arg;
      if (typeof input === 'string') {
        arg = input;
      } else if (input instanceof Blob && input[kHandle] !== undefined) {
        arg = input;
      } else if (input instanceof ArrayBuffer || ArrayBuffer.isView(input)) {
        arg = new Blob([input]);
      } else {
        throw new TypeError("Failed to execute 'createSource': expected a Blob, an ArrayBuffer, a typed array " +
                            'or a path in assets/, got ' + describeValue(input));
      }
      const source = new Source(kFactory);
      constructNative(source, Source, 'ImageDecoder.Source', [arg]);
      return source;
    }

    // Reads only the start of the image: width and height, type, whether it is animated. Does not
    // decode pixels
    static decodeHeader(source) {
      try {
        requireArgs(arguments, 1, 'decodeHeader');
        requireInstance(source, Source, 'decodeHeader');
        return nativeCallAsync(source, 'decodeHeader', []).then((raw) => new ImageInfo(kFactory, raw));
      } catch (err) {
        return Promise.reject(err);
      }
    }

    // Decodes to one Bitmap (the first frame for an animated image)
    static decodeBitmap(source, options) {
      return decode('decodeBitmap', arguments, source, options);
    }

    // Decodes to a Drawable: an AnimatedImageDrawable for an animated image, otherwise a
    // BitmapDrawable
    static decodeDrawable(source, options) {
      return decode('decodeDrawable', arguments, source, options);
    }

    static isMimeTypeSupported(mimeType) {
      requireArgs(arguments, 1, 'isMimeTypeSupported');
      return nativeClassCallValue('ImageDecoder', 'isMimeTypeSupported', [toText(mimeType)]);
    }
  }
  define(globalThis, 'ImageDecoder', ImageDecoder);

  function decode(name, args, source, options) {
    try {
      requireArgs(args, 1, name);
      requireInstance(source, Source, name);
      return nativeCallAsync(source, name, [settingsOf(options, name)]);
    } catch (err) {
      return Promise.reject(err);
    }
  }

  // Decoding settings, converted as a Web IDL dictionary: null / undefined is empty, and a member
  // that is undefined counts as not given. Enum names are checked by native (an invalid one is a
  // TypeError listing all allowed values)
  function settingsOf(options, where) {
    if (options == null) return {};
    if (typeof options !== 'object') {
      throw new TypeError(where + ': options must be an object, got ' + describeValue(options));
    }
    const out = {};
    const object = (key) => {
      const v = options[key];
      if (v === null || typeof v !== 'object') {
        throw new TypeError(where + ': ' + key + ' must be an object, got ' + describeValue(v));
      }
      return v;
    };
    const member = (obj, key, field) => {
      if (obj[field] === undefined) throw new TypeError(where + ': ' + key + '.' + field + ' is required');
      return toInteger(obj[field], where + ': ' + key + '.' + field);
    };
    if (options.targetSize !== undefined) {
      const s = object('targetSize');
      out.targetSize = [member(s, 'targetSize', 'width'), member(s, 'targetSize', 'height')];
    }
    if (options.targetSampleSize !== undefined) {
      out.targetSampleSize = toInteger(options.targetSampleSize, where + ': targetSampleSize');
    }
    if (options.crop !== undefined) {
      const c = object('crop');
      out.crop = ['left', 'top', 'right', 'bottom'].map((f) => member(c, 'crop', f));
    }
    for (const key of ['allocator', 'memorySizePolicy']) {
      if (options[key] !== undefined) out[key] = toText(options[key]);
    }
    for (const key of ['mutableRequired', 'unpremultipliedRequired', 'decodeAsAlphaMaskEnabled']) {
      if (options[key] !== undefined) out[key] = Boolean(options[key]);
    }
    return out;
  }

  // A source. It has no members and can only be passed to decode…
  class Source {
    constructor(token) {
      if (token !== kFactory) {
        throw new TypeError('Illegal constructor: use ImageDecoder.createSource()');
      }
    }
  }
  defineNested(ImageDecoder, 'Source', Source);

  // The result of decodeHeader: a snapshot with read-only fields
  class ImageInfo {
    #size;
    #mimeType;
    #isAnimated;

    constructor(token, raw) {
      if (token !== kFactory) {
        throw new TypeError('Illegal constructor: ImageDecoder.ImageInfo is created by ImageDecoder.decodeHeader()');
      }
      this.#size = Object.freeze({ width: raw.width, height: raw.height });
      this.#mimeType = raw.mimeType;
      this.#isAnimated = raw.isAnimated;
    }

    // { width, height }, pixels
    get size() { return this.#size; }
    get mimeType() { return this.#mimeType; }
    get isAnimated() { return this.#isAnimated; }
  }
  define(ImageDecoder, 'ImageInfo', ImageInfo);

  // ---- Bitmap ----

  class Bitmap {
    constructor() {
      throw new TypeError('Illegal constructor: Bitmap is created by ImageDecoder.decodeBitmap() ' +
                          'or Bitmap.createScaledBitmap() / Bitmap.createBitmap()');
    }

    // Reads one pixel, as a color string. Images kept in GPU memory (config 'hardware') cannot be
    // read
    getPixel(x, y) {
      requireArgs(arguments, 2, 'getPixel');
      return colorText(nativeCall(this, 'getPixel', [toInteger(x, 'getPixel'), toInteger(y, 'getPixel')]));
    }

    hasAlpha() {
      return nativeCall(this, 'hasAlpha', []);
    }

    // Frees the memory the pixels take right away. If it is still on a view afterwards, the whole App
    // crashes when the system draws it (same as Java)
    recycle() {
      nativeCall(this, 'recycle', []);
    }

    // Scales to a new image (Java may hand back the original as is). filter is whether to
    // interpolate when scaling
    static createScaledBitmap(src, dstWidth, dstHeight, filter) {
      requireArgs(arguments, 4, 'createScaledBitmap');
      requireInstance(src, Bitmap, 'createScaledBitmap');
      return nativeCallObject(src, 'createScaledBitmap', [
        toInteger(dstWidth, 'createScaledBitmap'), toInteger(dstHeight, 'createScaledBitmap'), Boolean(filter)]);
    }

    // Crops a region from the source image. Only the createBitmap(source, x, y, width, height)
    // overload is bound
    static createBitmap(source, x, y, width, height) {
      if (arguments.length !== 5) {
        throw new TypeError("Failed to execute 'createBitmap': only createBitmap(source, x, y, width, height) " +
                            'is supported, got ' + arguments.length + ' arguments');
      }
      requireInstance(source, Bitmap, 'createBitmap');
      return nativeCallObject(source, 'createBitmap', [x, y, width, height].map((v) => toInteger(v, 'createBitmap')));
    }
  }
  addAccessors(Bitmap.prototype, {
    width: readOnly('width'),
    height: readOnly('height'),
    // 'argb8888', 'hardware', 'rgb565'… (Bitmap.Config with underscores removed, in camelCase)
    config: readOnly('config'),
    // Pixels per inch; null means not set (DENSITY_NONE)
    density: nullableIntegerProp('density'),
    byteCount: readOnly('byteCount'),
    allocationByteCount: readOnly('allocationByteCount'),
    isMutable: readOnly('isMutable'),
    isPremultiplied: readOnly('isPremultiplied'),
    isRecycled: readOnly('isRecycled'),
  });
  defineNativeClass('Bitmap', Bitmap);

  // ---- BitmapDrawable ----

  class BitmapDrawable extends Drawable {
    // Java's first argument, Resources, is dropped; the activity's is used. bitmap may be null
    constructor(bitmap) {
      super();
      requireArgs(arguments, 1, 'BitmapDrawable');
      const b = bitmap == null ? null : requireInstance(bitmap, Bitmap, "Failed to construct 'BitmapDrawable'");
      constructNative(this, new.target, 'BitmapDrawable', [b]);
      own(this, 'bitmap', b);
    }

    get bitmap() {
      return own(this, 'bitmap', nativeCallObject(this, 'getBitmap', []));
    }

    setTileModeXY(x, y) {
      requireArgs(arguments, 2, 'setTileModeXY');
      nativeCall(this, 'setTileModeXY', [x == null ? null : toText(x), y == null ? null : toText(y)]);
    }
  }
  addAccessors(BitmapDrawable.prototype, {
    // 'clamp' | 'repeat' | 'mirror' | 'decal' (Android 12 and later); null means no tiling
    tileModeX: nullableEnumProp('tileModeX'),
    tileModeY: nullableEnumProp('tileModeY'),
    isFilterBitmap: booleanProp('isFilterBitmap'),
  });
  defineNativeClass('BitmapDrawable', BitmapDrawable);

  // ---- AnimatedImageDrawable ----

  const animationEvents = new Set(['animationstart', 'animationend']);

  class AnimatedImageDrawable extends Drawable {
    constructor() {
      throw new TypeError('Illegal constructor: AnimatedImageDrawable is created by ImageDecoder.decodeDrawable()');
    }

    // Starts playing. It only actually moves when the system draws it, so it must be in a view on
    // screen
    start() { nativeCall(this, 'start', []); }
    stop() { nativeCall(this, 'stop', []); }

    [kSubscribe](type, on) {
      if (animationEvents.has(type)) subscribeNative(this, type, on);
    }
  }
  addAccessors(AnimatedImageDrawable.prototype, {
    // How many more times to repeat after playing once; 'infinite' plays forever. The default is
    // what the file says
    repeatCount: [
      function () { return nativeGet(this, 'repeatCount'); },
      function (v) { nativeSet(this, 'repeatCount', typeof v === 'string' ? v : toInteger(v, 'repeatCount')); },
    ],
    isRunning: readOnly('isRunning'),
  });
  defineNativeClass('AnimatedImageDrawable', AnimatedImageDrawable);

  // ---- ImageView ----

  class ImageView extends View {
    constructor(context) {
      super(context);
      constructNative(this, new.target, 'ImageView', [context]);
    }

    // The view holds the Drawable it displays (with setImageBitmap, the BitmapDrawable the ImageView
    // created itself)
    get drawable() {
      return own(this, 'image', nativeCallObject(this, 'getDrawable', []));
    }

    setImageBitmap(bitmap) {
      requireArgs(arguments, 1, 'setImageBitmap');
      const b = bitmap == null ? null : requireInstance(bitmap, Bitmap, 'setImageBitmap');
      nativeCall(this, 'setImageBitmap', [b]);
      // The BitmapDrawable the system created (or reused) holds this image; the ownership edge is
      // recorded when drawable is read
      own(this, 'image', nativeCallObject(this, 'getDrawable', []));
    }

    setImageDrawable(drawable) {
      requireArgs(arguments, 1, 'setImageDrawable');
      const d = drawable == null ? null : requireInstance(drawable, Drawable, 'setImageDrawable');
      nativeCall(this, 'setImageDrawable', [d]);
      own(this, 'image', d);
    }

    // Tints the image: a color plus a blend mode (PorterDuff.Mode in camelCase, default 'srcAtop',
    // same as Java's one-argument version)
    setColorFilter(color, mode = 'srcAtop') {
      requireArgs(arguments, 1, 'setColorFilter');
      nativeCall(this, 'setColorFilter', [colorArgument('setColorFilter', color), toText(mode)]);
    }

    clearColorFilter() {
      nativeCall(this, 'clearColorFilter', []);
    }
  }
  addAccessors(ImageView.prototype, {
    scaleType: enumProp('scaleType'),
    adjustViewBounds: booleanProp('adjustViewBounds'),
    // Pixels; null means no limit
    maxWidth: nullableIntegerProp('maxWidth'),
    maxHeight: nullableIntegerProp('maxHeight'),
    // 0–255
    imageAlpha: integerProp('imageAlpha'),
    cropToPadding: booleanProp('cropToPadding'),
  });
  defineNativeClass('ImageView', ImageView);
})
