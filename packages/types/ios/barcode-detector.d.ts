// Detecting barcodes in images: BarcodeDetector (following the Web's Shape Detection API).

/**
 * Barcode formats, named as on the Web.
 *
 * - `'aztec'`, `'data_matrix'`, `'pdf417'`, `'qr_code'`: 2D codes
 * - `'code_128'`, `'code_39'`, `'code_93'`, `'codabar'`, `'itf'`: 1D codes
 * - `'ean_13'`, `'ean_8'`, `'upc_a'`, `'upc_e'`: product barcodes
 *
 * To find out which ones this device actually recognizes, call
 * `BarcodeDetector.getSupportedFormats()`.
 */
type BarcodeFormat =
  | 'aztec' | 'code_128' | 'code_39' | 'code_93' | 'codabar' | 'data_matrix'
  | 'ean_13' | 'ean_8' | 'itf' | 'pdf417' | 'qr_code' | 'upc_a' | 'upc_e';

/** Options for `new BarcodeDetector()`. */
interface BarcodeDetectorOptions {
  /**
   * Look only for these formats. When omitted, every format this device recognizes; when given,
   * must not be an empty array.
   */
  formats?: BarcodeFormat[];
}

/**
 * One barcode found. Coordinates are in image pixels, with the origin at the image's top-left
 * corner.
 */
interface DetectedBarcode {
  /** The barcode's content. An empty string when the content is not text. */
  readonly rawValue: string;
  /** The barcode's format. */
  readonly format: BarcodeFormat;
  /** The rectangle enclosing the barcode, in pixels. */
  readonly boundingBox: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  /**
   * The barcode's four corners, in pixels: top-left, top-right, bottom-right, bottom-left,
   * clockwise.
   */
  readonly cornerPoints: ReadonlyArray<{ readonly x: number; readonly y: number }>;
}

/**
 * Finds barcodes in an image. Detection runs in the background and does not block the UI.
 *
 * ```js
 * const detector = new BarcodeDetector({ formats: ['qr_code'] });
 * const codes = await detector.detect(image);
 * for (const code of codes) console.log(code.rawValue);
 * ```
 */
declare class BarcodeDetector {
  /**
   * Throws `TypeError` for an unknown format name, or when `formats` is an empty array.
   */
  constructor(options?: BarcodeDetectorOptions | null);
  /** The formats this device recognizes. */
  static getSupportedFormats(): Promise<BarcodeFormat[]>;
  /**
   * Finds the barcodes in an image and resolves to all of them; an empty array when there are
   * none.
   *
   * `image` is a `UIImage`, or a `Blob` holding the bytes of an image file (PNG, JPEG and the
   * like). Any other value, or bytes that cannot be decoded as an image, rejects with
   * `TypeError`.
   */
  detect(image: UIImage | Blob): Promise<DetectedBarcode[]>;
}
