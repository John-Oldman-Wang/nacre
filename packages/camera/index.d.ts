// Type definitions for @nacrejs/camera.
//
// Taking photos is a capability package: **without this package installed, these types do not
// exist**: `UIImagePickerController` does not exist in the editor and tsc reports an error if you
// use it, matching the runtime (the global has no such class).
//
// To use it, add this line at the top of your entry file:
//
//     /// <reference types="@nacrejs/camera" />
//
// UIViewController, UIImage and CGRect used here are global types declared by @nacrejs/types.
// **This file does not reference it itself**: an entry file using Nacre already references
// @nacrejs/types; a triple-slash reference here would make TypeScript fail to find it (TS2688) when
// the package is linked in through file: or a workspace. The relationship between the two packages
// is stated in peerDependencies.

/**
 * Where the camera UI gets its image from.
 *
 * - `camera`: the camera. **This package supports only this one**; `sourceType` can only be set to
 *   it
 * - `photoLibrary`, `savedPhotosAlbum`: the photo library. A newly created
 *   `UIImagePickerController` reads `photoLibrary` (the system default), but writing either of
 *   these values throws `TypeError`: picking from the photo library is another package,
 *   `@nacrejs/photos`
 */
type UIImagePickerControllerSourceType = 'photoLibrary' | 'camera' | 'savedPhotosAlbum';

/** Which camera to use. `rear` is on the back, `front` is on the screen side. */
type UIImagePickerControllerCameraDevice = 'rear' | 'front';

/** Flash. `auto` lets the system decide whether to fire based on ambient brightness. */
type UIImagePickerControllerCameraFlashMode = 'off' | 'auto' | 'on';

/**
 * The camera UI's own two events.
 *
 * - `'pick'`: the user took a photo and tapped "Use Photo"
 * - `'cancel'`: the user tapped Cancel
 *
 * Only one of them fires per presentation. In neither case does the system **close the camera UI by
 * itself**; call `dismissViewController()` in the listener.
 */
type UIImagePickerControllerEventType = 'pick' | 'cancel';

/**
 * Data carried by the `pick` event.
 */
declare class UIImagePickerControllerMediaEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UIImagePickerControllerMediaEvent, 'originalImage' | 'editedImage' | 'cropRect'>>);
  /** The photo taken, not cropped. */
  readonly originalImage: UIImage;
  /** The photo after the user cropped it. `null` when `allowsEditing` is off. */
  readonly editedImage: UIImage | null;
  /** Which part of the original the user cropped. `null` when `allowsEditing` is off. */
  readonly cropRect: CGRect | null;
}

/**
 * The event object for each event name on the camera UI: its own two, plus the four for the page
 * appearing and disappearing, and `traitchange` for appearance changes. Not the three modal ones.
 */
interface UIImagePickerControllerEventMap
  extends Omit<UIViewControllerEventMap, UIPresentationEventType> {
  'pick': UIImagePickerControllerMediaEvent;
  'cancel': Event;
}

/**
 * The system camera UI: the viewfinder, shutter, front/back camera switch, flash, and "Retake" and
 * "Use Photo" after shooting are all drawn by the system.
 *
 * It is a page, shown with `presentViewController()`. Set `sourceType` to `'camera'` first; taking
 * a photo or canceling each dispatches an event, and you close it in the listener.
 *
 * ```js
 * const picker = new UIImagePickerController();
 * picker.sourceType = 'camera';
 * picker.addEventListener('pick', (e) => {
 *   imageView.image = e.originalImage;
 *   picker.dismissViewController({ animated: true });
 * });
 * picker.addEventListener('cancel', () => {
 *   picker.dismissViewController({ animated: true });
 * });
 * vc.presentViewController(picker, { animated: true });
 * ```
 *
 * The app's `nacre.config.json` must contain `NSCameraUsageDescription` (the sentence telling the
 * user "why the camera is needed"); without it, generating the project reports an error.
 *
 * In ObjC it inherits from `UINavigationController`; here it inherits from `UIViewController`,
 * without the navigation stack members.
 */
declare class UIImagePickerController extends UIViewController {
  /**
   * Independent of hardware; it can be created on any device. When new, `sourceType` is
   * `'photoLibrary'`.
   */
  constructor();

  /**
   * Whether this source type is available on this device. A wrong value throws `TypeError`.
   *
   * `'camera'` being available does not mean there is a camera: on the simulator it is `true`,
   * while `isCameraDeviceAvailable()` is `false` for both cameras. Ask both before taking a photo.
   */
  static isSourceTypeAvailable(sourceType: UIImagePickerControllerSourceType): boolean;
  /** Whether this device has this camera. A wrong value throws `TypeError`. */
  static isCameraDeviceAvailable(cameraDevice: UIImagePickerControllerCameraDevice): boolean;
  /** Whether this camera has a flash. A wrong value throws `TypeError`. */
  static isFlashAvailableForCameraDevice(
    cameraDevice: UIImagePickerControllerCameraDevice,
  ): boolean;

  /**
   * The camera UI's two events, plus the four for the page appearing and disappearing, and
   * `traitchange` for appearance changes.
   *
   * The page's `beforedismiss` / `dismiss` / `dismissattempt` cannot be used here; listening to
   * them throws `TypeError`: whether the camera UI closes is decided by the `pick` and `cancel`
   * listeners.
   */
  addEventListener<K extends keyof UIImagePickerControllerEventMap>(
    type: K,
    callback: ((event: UIImagePickerControllerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof UIImagePickerControllerEventMap>(
    type: K,
    callback: ((event: UIImagePickerControllerEventMap[K]) => void) | null,
  ): void;

  /**
   * Where the image comes from. Reads `'photoLibrary'` when newly created.
   *
   * Only `'camera'` can be written. Throws `TypeError` when writing `'photoLibrary'` or
   * `'savedPhotosAlbum'` (use `@nacrejs/photos`), or when the camera source is not available on
   * this device.
   */
  get sourceType(): UIImagePickerControllerSourceType;
  set sourceType(value: 'camera');

  /**
   * Default `false`. When `true`, the user can move and scale the photo to crop it after taking it,
   * and the event gains `editedImage` and `cropRect`.
   */
  allowsEditing: boolean;

  /**
   * Which camera to open with, default `'rear'`. The user can still switch in the camera UI.
   *
   * Can only be read or written when `sourceType` is `'camera'`, otherwise throws `TypeError`.
   * Writing a camera this device does not have also throws.
   */
  cameraDevice: UIImagePickerControllerCameraDevice;

  /**
   * Flash, default `'auto'`. The user can still change it in the camera UI.
   *
   * Can only be read or written when `sourceType` is `'camera'`, otherwise throws `TypeError`.
   */
  cameraFlashMode: UIImagePickerControllerCameraFlashMode;
}
