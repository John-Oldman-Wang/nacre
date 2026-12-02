// Type definitions for @nacrejs/photos: picking images from the photo library and saving images
// to it.
//
// **Without this package these types do not exist**: `PHPickerViewController` is unknown to the
// editor and tsc reports any use, matching what the runtime actually provides (there is no such
// global class).
//
// To use it, add one line at the top of the entry file:
//
//     /// <reference types="@nacrejs/photos" />
//
// NSObject, UIViewController and UIImage used here are global types declared by @nacrejs/types.
// **This file does not reference it itself**: an entry file that uses Nacre already references
// @nacrejs/types, and a triple-slash reference here makes TypeScript fail to find it when the
// package is linked in via file: or a workspace (it reports TS2688). The relationship between
// the two packages is in peerDependencies.

// ---------- Picking images ----------

/**
 * Which format the picker hands over when an item is available in several formats.
 */
type PHPickerConfigurationAssetRepresentationMode =
  /** Let the system decide. The default. */
  | 'automatic'
  /** Prefer the original format without transcoding (a HEIC photo comes as HEIC). */
  | 'current'
  /**
   * Prefer the most widely supported format, transcoding if needed (HEIC becomes JPEG). Transcoding
   * takes time.
   */
  | 'compatible';

/**
 * How items are selected.
 */
type PHPickerConfigurationSelection =
  /** Default: a check mark on each selected item. */
  | 'default'
  /** Items are numbered in the order they were selected, and results come in that order. */
  | 'ordered'
  /**
   * Dispatches `pick` each time an item is selected or deselected, without waiting for the user to
   * tap "Add".
   */
  | 'continuous'
  /** `continuous` plus numbering. */
  | 'continuousAndOrdered';

/** How the picker looks. */
type PHPickerMode =
  /** The full picker. The default. */
  | 'default'
  /** A single row of thumbnails, for a picker embedded in a page. */
  | 'compact';

/**
 * Which kinds of items the picker shows.
 *
 * There is no `new`. Take one of the twelve ready-made filters from the class, or combine them
 * with the three class methods:
 *
 * ```js
 * config.filter = PHPickerFilter.imagesFilter;                 // images only
 * config.filter = PHPickerFilter.anyFilterMatchingSubfilters(  // images and videos
 *   [PHPickerFilter.imagesFilter, PHPickerFilter.videosFilter]);
 * ```
 *
 * Each of the twelve ready-made filters is the same object on every read, so `===` works.
 * Combined filters and filters read back from `config.filter` are separate objects; compare
 * them with `isEqual()`.
 */
declare class PHPickerFilter extends NSObject {
  /** There is no public constructor. */
  private constructor();

  /** Images, including Live Photos. */
  static readonly imagesFilter: PHPickerFilter;
  /** Videos. */
  static readonly videosFilter: PHPickerFilter;
  /** Live Photos. */
  static readonly livePhotosFilter: PHPickerFilter;
  /** Photos with a depth effect (Portrait mode). */
  static readonly depthEffectPhotosFilter: PHPickerFilter;
  /** Burst photos. */
  static readonly burstsFilter: PHPickerFilter;
  /** Panoramas. */
  static readonly panoramasFilter: PHPickerFilter;
  /** Screenshots. */
  static readonly screenshotsFilter: PHPickerFilter;
  /** Screen recordings. */
  static readonly screenRecordingsFilter: PHPickerFilter;
  /** Cinematic-mode videos. */
  static readonly cinematicVideosFilter: PHPickerFilter;
  /** Slow-motion videos. */
  static readonly slomoVideosFilter: PHPickerFilter;
  /** Time-lapse videos. */
  static readonly timelapseVideosFilter: PHPickerFilter;
  /** Spatial photos and spatial videos. */
  static readonly spatialMediaFilter: PHPickerFilter;

  /** Matches any one of the subfilters. An empty array throws `TypeError`. */
  static anyFilterMatchingSubfilters(subfilters: Iterable<PHPickerFilter>): PHPickerFilter;
  /** Matches every subfilter. An empty array throws `TypeError`. */
  static allFilterMatchingSubfilters(subfilters: Iterable<PHPickerFilter>): PHPickerFilter;
  /** Matches anything that does not match this subfilter. */
  static notFilterOfSubfilter(subfilter: PHPickerFilter): PHPickerFilter;

  /** Whether two filters mean the same thing. `false` when `other` is not a filter. */
  isEqual(other: unknown): boolean;
}

/**
 * Picker configuration. It is **copied** when a picker is created, so later changes to it do
 * not affect pickers already created.
 *
 * ```js
 * const config = new PHPickerConfiguration();
 * config.selectionLimit = 3;
 * config.filter = PHPickerFilter.imagesFilter;
 * ```
 */
declare class PHPickerConfiguration extends NSObject {
  constructor();

  /**
   * The maximum number of items to select. Defaults to 1; 0 means no limit. A negative number
   * throws `TypeError`.
   */
  selectionLimit: number;
  /**
   * Which kinds of items to show. Defaults to `null`: everything.
   *
   * The system stores a copy: what you read back is not the object you wrote, so compare with
   * `isEqual()`.
   */
  filter: PHPickerFilter | null;
  /** Which format to hand over when an item has several. Defaults to `'automatic'`. */
  preferredAssetRepresentationMode: PHPickerConfigurationAssetRepresentationMode;
  /** How items are selected. Defaults to `'default'`. */
  selection: PHPickerConfigurationSelection;
  /** How the picker looks. Defaults to `'default'`. */
  mode: PHPickerMode;
}

/**
 * One item the user selected in the picker. Only the `pick` event can provide one.
 *
 * It is not an image itself; get the image from `itemProvider`.
 */
declare class PHPickerResult extends NSObject {
  /** Only the picker can provide one. */
  private constructor();

  /** The item's content is loaded from this. */
  readonly itemProvider: NSItemProvider;
}

/**
 * Provides one item's content. Each picker result carries one, and the image is loaded from it:
 *
 * ```js
 * if (provider.canLoadObjectOfClass(UIImage)) {
 *   const image = await provider.loadObjectOfClass(UIImage);
 * }
 * ```
 *
 * Only the members needed to load an image are available, and only `UIImage` is supported.
 */
declare class NSItemProvider extends NSObject {
  /**
   * Creates a provider from an object (`initWithObject:`). Only `UIImage` is accepted; anything
   * else throws `TypeError`.
   */
  constructor(object: UIImage);

  /**
   * The formats this item is available in, as Uniform Type Identifiers: `'public.jpeg'`,
   * `'public.heic'`, `'com.apple.quicktime-movie'`, …
   */
  readonly registeredTypeIdentifiers: string[];
  /** The file name the system suggests, without an extension. `null` when there is none. */
  readonly suggestedName: string | null;

  /**
   * Whether the item is of a given kind. `'public.image'` is an image, `'public.movie'` is a
   * video.
   */
  hasItemConformingToTypeIdentifier(typeIdentifier: string): boolean;
  /**
   * Whether an object of this class can be loaded. Only `UIImage` is supported; any other class
   * throws `TypeError`. `false` when the selected item is a video.
   */
  canLoadObjectOfClass(aClass: typeof UIImage): boolean;
  /**
   * Loads an object of this class. Only `UIImage` is supported; any other class throws
   * `TypeError`.
   *
   * Rejects when it cannot be loaded: `NotSupportedError` when the item is not an image,
   * `NotReadableError` (with `code` and `domain`) when reading fails. A photo stored in iCloud is
   * downloaded first, so this can take a few seconds.
   */
  loadObjectOfClass(aClass: typeof UIImage): Promise<UIImage>;
}

/** The picker's own event names. There is only one: the user finished selecting, or canceled. */
type PHPickerViewControllerEventType = 'pick';

/**
 * The data carried by the `pick` event.
 */
declare class PHPickerViewControllerFinishEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<PHPickerViewControllerFinishEvent, 'results'>>);
  /** The selected items. An empty array when the user tapped Cancel. */
  readonly results: readonly PHPickerResult[];
}

/** The event object for each event name on the picker: its own `pick`, plus the page's events. */
interface PHPickerViewControllerEventMap extends UIViewControllerEventMap {
  'pick': PHPickerViewControllerFinishEvent;
}

/**
 * The system photo picker. It is a page; present it with `presentViewController()`.
 *
 * It runs in the system's own process and the app receives only the items the user selected,
 * so it **needs no photo library permission** and shows no permission prompt.
 *
 * Dispatches `pick` when the user finishes selecting or cancels. The system **does not dismiss
 * it by itself**; call `dismissViewController()` in the listener.
 *
 * ```js
 * const config = new PHPickerConfiguration();
 * config.filter = PHPickerFilter.imagesFilter;
 * const picker = new PHPickerViewController(config);
 * picker.addEventListener('pick', async (e) => {
 *   const { results } = e;
 *   picker.dismissViewController({ animated: true });
 *   if (results.length === 0) return;   // canceled
 *   imageView.image = await results[0].itemProvider.loadObjectOfClass(UIImage);
 * });
 * page.presentViewController(picker, { animated: true });
 * ```
 */
declare class PHPickerViewController extends UIViewController {
  /**
   * The configuration is copied here. A missing configuration, or one that is not a
   * `PHPickerConfiguration`, throws `TypeError`.
   */
  constructor(configuration: PHPickerConfiguration);

  /** The copy of the configuration made at construction. */
  readonly configuration: PHPickerConfiguration;

  addEventListener<K extends keyof PHPickerViewControllerEventMap>(
    type: K,
    callback: ((event: PHPickerViewControllerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are treated as custom events: `dispatchEvent` is a public API, so JS can dispatch
   * its own events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof PHPickerViewControllerEventMap>(
    type: K,
    callback: ((event: PHPickerViewControllerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

// ---------- Saving images ----------

/**
 * Photo library access level. There is only "add": save items to the library without being able
 * to read what is already in it.
 *
 * ObjC's `PHAccessLevelReadWrite` (read the whole library) is not bound; passing it throws
 * `TypeError`.
 */
type PHAccessLevel = 'addOnly';

/** Photo library authorization status. */
type PHAuthorizationStatus =
  /** The user has not been asked yet. */
  | 'notDetermined'
  /**
   * Restricted by the system (parental controls and the like). The user cannot change it either.
   */
  | 'restricted'
  /** The user denied access. */
  | 'denied'
  /** The user granted access. */
  | 'authorized'
  /** The user granted access to only some photos. Never occurs with the "add" access level. */
  | 'limited';

/**
 * The error a failed save rejects with.
 *
 * - `'NotAllowedError'`: the user did not grant access, or it is restricted by the system. A
 *   `DOMException`
 * - `'InvalidStateError'`: the project's Info.plist has no `NSPhotoLibraryAddUsageDescription`.
 *   A `DOMException`
 * - `'NSError'`: any other failure. An `NSError`; `code` and `domain` are the system's raw values
 *
 * When either of the first two comes from a system error, the raw error is on `cause` (an
 * `NSError`).
 */
type PHPhotoLibraryError =
  | (DOMException & { readonly name: 'NotAllowedError' | 'InvalidStateError'; readonly cause?: NSError })
  | (NSError & { readonly name: 'NSError' });

/** The changes for `performChanges()` to make. There is only one kind for now. */
interface PHPhotoLibraryChanges {
  /** Save this image as a new photo in the library. */
  creationRequestForAssetFromImage: UIImage;
}

/**
 * The photo library. Only the "add" path is bound: saving an image to it.
 *
 * ```js
 * await PHPhotoLibrary.sharedPhotoLibrary.performChanges({
 *   creationRequestForAssetFromImage: image,
 * });
 * ```
 *
 * The project must set `NSPhotoLibraryAddUsageDescription` under `infoPlist` in
 * `nacre.config.json`.
 */
declare class PHPhotoLibrary extends NSObject {
  /** There is only one; use `PHPhotoLibrary.sharedPhotoLibrary`. */
  private constructor();

  /** The system photo library. Every read returns the same object. */
  static readonly sharedPhotoLibrary: PHPhotoLibrary;

  /** The current authorization status. Only reads it; never shows a prompt. */
  static authorizationStatusForAccessLevel(accessLevel: PHAccessLevel): PHAuthorizationStatus;
  /**
   * Requests permission and resolves to the authorization status. Shows the system prompt if the
   * user has not been asked yet; otherwise shows nothing and returns the current status.
   *
   * An invalid `accessLevel` throws `TypeError` synchronously instead of rejecting.
   */
  static requestAuthorizationForAccessLevel(accessLevel: PHAccessLevel): Promise<PHAuthorizationStatus>;

  /**
   * Changes the photo library. There is only one kind of change for now:
   * `{ creationRequestForAssetFromImage: image }`, which saves an image as a new photo.
   *
   * If the user has not been asked yet, the permission prompt is shown first. If the user does
   * not grant access, it rejects with `name` `NotAllowedError`; see `PHPhotoLibraryError`.
   *
   * Bad arguments throw `TypeError` synchronously instead of rejecting.
   */
  performChanges(changes: PHPhotoLibraryChanges): Promise<void>;
}
