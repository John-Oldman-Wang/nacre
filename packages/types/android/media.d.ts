// Picking and saving photos and videos: activity.pickVisualMedia() (the system's photo picker),
// the writing half of application.contentResolver, and the MediaStore constants.
//
// Saving an image is three calls, Android's own way:
//
// ```js
// const resolver = application.contentResolver;
// const C = MediaStore.MediaColumns;
// const images = MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
// const uri = await resolver.insert(images, {
//   [C.DISPLAY_NAME]: 'receipt.png', [C.MIME_TYPE]: 'image/png', [C.IS_PENDING]: 1,
// });
// if (uri !== null) {
//   await resolver.write(uri, blob);
//   await resolver.update(uri, { [C.IS_PENDING]: 0 });
// }
// ```
//
// Neither picking nor saving the App's own media needs a permission.

/** What the photo picker shows. */
type PickVisualMediaType = 'imageAndVideo' | 'imageOnly' | 'videoOnly';

/** The tab the photo picker opens on. */
type PickVisualMediaTab = 'photos' | 'albums';

interface PickVisualMediaOptions {
  /** Defaults to `'imageAndVideo'`. Ignored when `mimeType` is given. */
  mediaType?: PickVisualMediaType;
  /** Only this MIME type (`'image/gif'`). Defaults to `null`. Empty is a `TypeError`. */
  mimeType?: string | null;
  /**
   * How many the user may pick: 1 picks one, more lets the user pick several. Defaults to 1. Under
   * 1, or over the picker's limit, is a `RangeError` whose message gives the limit.
   */
  maxItems?: number;
  /** With several, number them in the order tapped. Defaults to `false`. */
  isOrderedSelection?: boolean;
  /** Defaults to `'photos'`. */
  defaultTab?: PickVisualMediaTab;
  /** The picker's accent color, a color string. Defaults to `null` (the system's). */
  accentColor?: string | null;
}

interface TakePictureOptions {
  /**
   * Optional absolute file path inside shareable app directories (`files`, `cache`, external
   * `files`, or external `cache`). When omitted, a temporary `.jpg` file is created under `cache`.
   */
  path?: string | null;
}

interface Activity {
  /**
   * Shows the system's photo picker (or its file chooser, where there is no photo picker) over this
   * activity. Fulfills with the `content://` addresses picked, in order; `[]` when the user backs
   * out. Read them with `application.contentResolver.read()`; to keep reading them after the App's
   * process ends, call `takePersistableUriPermission()`.
   *
   * Throws on the spot: a `TypeError` / `RangeError` for wrong options, an `InvalidStateError`
   * `DOMException` when the activity is destroyed or a picker opened on it is still up. Rejects with
   * an `AbortError` `DOMException` when the activity is destroyed before the user picks, a
   * `NotSupportedError` `DOMException` when no app on the device can pick photos.
   */
  pickVisualMedia(options?: PickVisualMediaOptions): Promise<string[]>;
  /**
   * Opens the system camera over this activity to take a single photo into an app sandbox file.
   * Fulfills with the captured file path, or `null` when the user cancels (and cleans up any newly
   * created placeholder file).
   *
   * Requires no manifest permission by default; if the app declares `android.permission.CAMERA` in
   * `nacre.config.json`, runtime permission must be granted first or the Promise rejects with
   * `NotAllowedError`.
   */
  takePicture(options?: TakePictureOptions): Promise<string | null>;
}

/**
 * Column values for `insert()` and `update()`: column name → value. A safe integer is stored as an
 * integer, other numbers as decimals; a `Uint8Array` as bytes. `undefined` leaves the column out.
 */
type ContentValues = Record<string, string | number | boolean | null | Uint8Array | undefined>;

/** A persisted grant to an address. Frozen. */
interface UriPermission {
  readonly uri: string;
  readonly isReadPermission: boolean;
  readonly isWritePermission: boolean;
  /** When it was taken, in milliseconds since 1970. */
  readonly persistedTime: number;
}

interface ContentResolver {
  /**
   * Adds a row to the collection at `uri`. Fulfills with the new row's address, or `null` when the
   * provider gave none. Rejects with a `TypeError` for wrong arguments, a `DOMException` otherwise
   * (`NotAllowedError`, `NotFoundError`, `QuotaExceededError`, `OperationError`) whose `cause` is
   * the Java exception.
   */
  insert(uri: string, values: ContentValues): Promise<string | null>;
  /**
   * Changes the row(s) at `uri`. Fulfills with how many changed. Rejects like `insert()`; a row the
   * App saved and has since deleted is a `NotAllowedError`.
   */
  update(uri: string, values: ContentValues): Promise<number>;
  /** Deletes the row(s) at `uri`. Fulfills with how many were deleted. Rejects like `insert()`. */
  delete(uri: string): Promise<number>;
  /**
   * Writes the content at `uri` on a background thread. Clears it first unless `append` is `true`.
   * Rejects like `insert()`.
   */
  write(uri: string, data: Blob | ArrayBuffer | ArrayBufferView, options?: { append?: boolean }): Promise<void>;
  /**
   * Keeps the App's grant to `uri` (from the photo picker, say) after its process ends. `read`
   * defaults to `true`, `write` to `false`; both `false` is a `TypeError`. Throws a
   * `NotAllowedError` `DOMException` when there is no grant that can be kept.
   */
  takePersistableUriPermission(uri: string, options?: { read?: boolean; write?: boolean }): void;
  /** Gives a kept grant back. Options as for `takePersistableUriPermission()`. */
  releasePersistableUriPermission(uri: string, options?: { read?: boolean; write?: boolean }): void;
  /** The grants the App keeps. Frozen. Only the App changes them, so there is no event. */
  readonly persistedUriPermissions: readonly UriPermission[];
}

/** One media collection's addresses. */
interface MediaStoreCollection {
  /**
   * The collection across all external volumes (`content://media/external/…`). To save into it, use
   * `getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)`.
   */
  readonly EXTERNAL_CONTENT_URI: string;
  /** The collection on the volume `volumeName` (`MediaStore.VOLUME_EXTERNAL`…). Empty is a `TypeError`. */
  getContentUri(volumeName: string): string;
}

/** MediaStore's column names, Java's `MediaStore.MediaColumns`. Frozen. */
interface MediaStoreColumns {
  readonly ALBUM: string;
  readonly ALBUM_ARTIST: string;
  readonly ARTIST: string;
  readonly AUTHOR: string;
  readonly BITRATE: string;
  readonly BUCKET_DISPLAY_NAME: string;
  readonly BUCKET_ID: string;
  readonly CAPTURE_FRAMERATE: string;
  readonly CD_TRACK_NUMBER: string;
  readonly COMPILATION: string;
  readonly COMPOSER: string;
  readonly DATE_ADDED: string;
  readonly DATE_EXPIRES: string;
  readonly DATE_MODIFIED: string;
  readonly DATE_TAKEN: string;
  readonly DISC_NUMBER: string;
  readonly DISPLAY_NAME: string;
  readonly DOCUMENT_ID: string;
  readonly DURATION: string;
  readonly GENERATION_ADDED: string;
  readonly GENERATION_MODIFIED: string;
  readonly GENRE: string;
  readonly HEIGHT: string;
  /** Android 16 and later. */
  readonly INFERRED_DATE?: string;
  readonly INSTANCE_ID: string;
  readonly IS_DOWNLOAD: string;
  readonly IS_DRM: string;
  readonly IS_FAVORITE: string;
  readonly IS_PENDING: string;
  readonly IS_TRASHED: string;
  readonly MIME_TYPE: string;
  readonly NUM_TRACKS: string;
  /** Android 16 and later. */
  readonly OEM_METADATA?: string;
  readonly ORIENTATION: string;
  readonly ORIGINAL_DOCUMENT_ID: string;
  readonly OWNER_PACKAGE_NAME: string;
  readonly RELATIVE_PATH: string;
  readonly RESOLUTION: string;
  readonly SIZE: string;
  readonly TITLE: string;
  readonly VOLUME_NAME: string;
  readonly WIDTH: string;
  readonly WRITER: string;
  readonly XMP: string;
  readonly YEAR: string;
}

/** The shared media collections' addresses and column names, Java's `MediaStore`. Cannot be constructed. */
declare class MediaStore {
  private constructor();
  /** `'external'`: every external volume. */
  static readonly VOLUME_EXTERNAL: string;
  /** `'external_primary'`: the primary external volume. */
  static readonly VOLUME_EXTERNAL_PRIMARY: string;
  static readonly MediaColumns: MediaStoreColumns;
  static readonly Images: { readonly Media: MediaStoreCollection };
  static readonly Video: { readonly Media: MediaStoreCollection };
  static readonly Audio: { readonly Media: MediaStoreCollection };
  static readonly Downloads: MediaStoreCollection;
  /** Every kind of file. Only `getContentUri()`, as in Java. */
  static readonly Files: { getContentUri(volumeName: string): string };
}
