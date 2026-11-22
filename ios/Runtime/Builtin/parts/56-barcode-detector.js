// Recognizing barcodes in images: BarcodeDetector (following the Web's Shape Detection API).
// The native side is in NacreBarcodeDetector.mm; the top of that file explains why it is built this
// way.
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    constructNative,
    defineNativeClass,
    describeValue,
    finalCheck,
    has,
    kHandle,
    nativeCallAsync,
    nativeClassCallValue,
  } = ctx;

  // Everything in the Web's BarcodeFormat except unknown. unknown only appears in results and can't
  // be used for construction; and since no code without a Web name is searched for here, it never
  // appears in results either
  const FORMATS = ['aztec', 'code_128', 'code_39', 'code_93', 'codabar', 'data_matrix',
                   'ean_13', 'ean_8', 'itf', 'pdf417', 'qr_code', 'upc_a', 'upc_e'];

  // Converts options.formats (sequence<BarcodeFormat>) per Web IDL: it must be an iterable, each
  // item is converted as a string, then the name is checked
  function toFormats(value) {
    if (value === null || typeof value !== 'object' || typeof value[Symbol.iterator] !== 'function') {
      throw new TypeError('BarcodeDetector formats must be an array of format names, got ' +
                          describeValue(value));
    }
    const list = Array.from(value, (item) => String(item));
    for (const name of list) {
      if (!FORMATS.includes(name)) {
        throw new TypeError('BarcodeDetector formats has no value ' + JSON.stringify(name) +
                            '; expected one of: ' + FORMATS.join(', '));
      }
    }
    // The Web's rule: if given, it must not be empty
    if (list.length === 0) throw new TypeError('BarcodeDetector formats must not be empty');
    return list;
  }

  // An upper-layer class that extends nothing: it fires no events and isn't an iOS object
  defineNativeClass('BarcodeDetector', class BarcodeDetector {
    constructor(options) {
      finalCheck(new.target);
      const o = options == null ? {} : options;
      if (typeof o !== 'object' && typeof o !== 'function') {
        throw new TypeError('BarcodeDetector options must be an object, got ' + describeValue(o));
      }
      const formats = has(o, 'formats') ? toFormats(o.formats) : null;
      constructNative(this, new.target, 'BarcodeDetector', [formats]);
    }
    /** The formats this device recognizes */
    static getSupportedFormats() {
      try {
        return Promise.resolve(nativeClassCallValue('BarcodeDetector', 'supportedFormats', []));
      } catch (err) {
        return Promise.reject(err);
      }
    }
    /**
     * Finds the barcodes in an image. image is a UIImage or a Blob holding image bytes; recognition
     * runs in the background
     */
    detect(image) {
      // A method that returns a Promise rejects on bad arguments per Web IDL rather than throwing
      // synchronously
      if (this == null || this[kHandle] === undefined) {
        return Promise.reject(new TypeError('detect: Illegal invocation'));
      }
      if (!(image instanceof UIImage) && !(image instanceof Blob)) {
        return Promise.reject(new TypeError('detect needs a UIImage or a Blob, got ' +
                                            describeValue(image)));
      }
      try {
        return nativeCallAsync(this, 'detect', [image]);
      } catch (err) {
        return Promise.reject(err);
      }
    }
  });
})
