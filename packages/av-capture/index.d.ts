// Type definitions for @nacrejs/av-capture.
//
// Camera preview and code scanning are a capability package: **without this package installed,
// these types do not exist**, and the global has no AVCaptureSession and related classes either.
//
// To use them, add this line at the top of your entry file:
//
//     /// <reference types="@nacrejs/av-capture" />
//
// NSObject, CALayer, CGRect, CGPoint and Event used here are global types declared by
// @nacrejs/types. This file does not reference it itself (for the reason, see index.d.ts of
// @nacrejs/core-location).
//
// It only covers "preview + metadata recognition (barcodes, faces)": no photo capture, video
// recording, per-frame pixels, microphone, multiple cameras at once, or AVCaptureConnection.

/** Media type. This package only does video (the camera). */
type AVMediaType = 'video';

/**
 * The user's decision on "can this app use the camera".
 *
 * - `'notDetermined'`: the user has not been asked yet
 * - `'restricted'`: a restriction on the device does not allow it (parental controls and the like);
 *   the user cannot change it
 * - `'denied'`: the user declined
 * - `'authorized'`: allowed
 */
type AVAuthorizationStatus = 'notDetermined' | 'restricted' | 'denied' | 'authorized';

/**
 * Which side of the device the camera is on. `'unspecified'` means no particular side (when
 * searching: either side).
 */
type AVCaptureDevicePosition = 'unspecified' | 'back' | 'front';

/**
 * Kind of camera.
 *
 * - `'builtInWideAngleCamera'`: wide angle, every iPhone has one
 * - `'builtInUltraWideCamera'`, `'builtInTelephotoCamera'`: ultra wide, telephoto
 * - `'builtInDualCamera'`, `'builtInDualWideCamera'`, `'builtInTripleCamera'`: one device combining
 *   several lenses, switching automatically by zoom factor
 * - `'builtInTrueDepthCamera'`, `'builtInLiDARDepthCamera'`: with depth
 * - `'builtInOuterUltraWideCamera'`, `'builtInInnerUltraWideCamera'`: only from iOS 27.1
 * - `'continuityCamera'`, `'external'`: external
 */
type AVCaptureDeviceType =
  | 'builtInWideAngleCamera' | 'builtInTelephotoCamera' | 'builtInUltraWideCamera'
  | 'builtInOuterUltraWideCamera' | 'builtInInnerUltraWideCamera'
  | 'builtInDualCamera' | 'builtInDualWideCamera' | 'builtInTripleCamera'
  | 'builtInTrueDepthCamera' | 'builtInLiDARDepthCamera' | 'continuityCamera' | 'external';

/** Torch (the flashlight): off, on, or automatic based on ambient light. */
type AVCaptureTorchMode = 'off' | 'on' | 'auto';

/**
 * Focus mode.
 *
 * - `'locked'`: focus is locked in place
 * - `'autoFocus'`: focus once, then lock
 * - `'continuousAutoFocus'`: keep focusing automatically
 */
type AVCaptureFocusMode = 'locked' | 'autoFocus' | 'continuousAutoFocus';

/**
 * Which distance range autofocus searches: unrestricted, near, far. `'near'` is faster for scanning
 * codes.
 */
type AVCaptureAutoFocusRangeRestriction = 'none' | 'near' | 'far';

/**
 * Quality preset of the session.
 *
 * - `'high'`: the default
 * - `'photo'`, `'medium'`, `'low'`
 * - `'352x288'`, `'640x480'`, `'1280x720'`, `'1920x1080'`, `'3840x2160'`: fixed resolutions
 * - `'iFrame960x540'`, `'iFrame1280x720'`
 * - `'inputPriority'`: decided by the camera's current format, not by the session
 */
type AVCaptureSessionPreset =
  | 'photo' | 'high' | 'medium' | 'low'
  | '352x288' | '640x480' | '1280x720' | '1920x1080' | '3840x2160'
  | 'iFrame960x540' | 'iFrame1280x720' | 'inputPriority';

/**
 * Why the session was interrupted.
 *
 * - `'videoDeviceNotAvailableInBackground'`: the app went to the background
 * - `'audioDeviceInUseByAnotherClient'`: the microphone is in use by another app
 * - `'videoDeviceInUseByAnotherClient'`: the camera is in use by another app
 * - `'videoDeviceNotAvailableWithMultipleForegroundApps'`: split screen and the like, more than one
 *   app in the foreground
 * - `'videoDeviceNotAvailableDueToSystemPressure'`: the device is too hot or similar, and the
 *   system took the camera back
 * - `'sensitiveContentMitigationActivated'`: the system's sensitive content protection kicked in
 */
type AVCaptureSessionInterruptionReason =
  | 'videoDeviceNotAvailableInBackground' | 'audioDeviceInUseByAnotherClient'
  | 'videoDeviceInUseByAnotherClient' | 'videoDeviceNotAvailableWithMultipleForegroundApps'
  | 'videoDeviceNotAvailableDueToSystemPressure' | 'sensitiveContentMitigationActivated';

/**
 * Kinds of metadata that can be recognized.
 *
 * Codes: `'qrCode'`, `'microQRCode'`, `'aztecCode'`, `'dataMatrixCode'`, `'pdf417Code'`,
 * `'microPDF417Code'`, `'code128Code'`, `'code39Code'`, `'code39Mod43Code'`, `'code93Code'`,
 * `'codabarCode'`, `'ean13Code'`, `'ean8Code'`, `'upceCode'`, `'interleaved2of5Code'`,
 * `'itf14Code'`, `'gs1DataBarCode'`, `'gs1DataBarExpandedCode'`, `'gs1DataBarLimitedCode'`.
 *
 * Others: `'face'` (faces), `'humanBody'`, `'humanFullBody'`, `'catHead'`, `'catBody'`,
 * `'dogHead'`, `'dogBody'`, `'salientObject'` (the most prominent thing in the frame), and from iOS
 * 27 `'focusTrackedObject'`, `'cinematicVideoMetadata'`.
 */
type AVMetadataObjectType =
  | 'qrCode' | 'microQRCode' | 'aztecCode' | 'dataMatrixCode' | 'pdf417Code' | 'microPDF417Code'
  | 'code128Code' | 'code39Code' | 'code39Mod43Code' | 'code93Code' | 'codabarCode'
  | 'ean13Code' | 'ean8Code' | 'upceCode' | 'interleaved2of5Code' | 'itf14Code'
  | 'gs1DataBarCode' | 'gs1DataBarExpandedCode' | 'gs1DataBarLimitedCode'
  | 'face' | 'humanBody' | 'humanFullBody' | 'catHead' | 'catBody' | 'dogHead' | 'dogBody'
  | 'salientObject' | 'focusTrackedObject' | 'cinematicVideoMetadata';

/**
 * How the preview fills the layer.
 *
 * - `'resizeAspect'`: keep the aspect ratio and fit the whole frame, possibly leaving bars. The
 *   default
 * - `'resizeAspectFill'`: keep the aspect ratio and fill the layer, cropping the excess
 * - `'resize'`: stretch to the size of the layer
 */
type AVLayerVideoGravity = 'resize' | 'resizeAspect' | 'resizeAspectFill';

/**
 * A camera. Cannot be constructed with `new`; get one from `defaultDeviceWithMediaType()` or
 * `defaultDeviceWithDeviceType()`.
 *
 * Before writing properties (torch, zoom, focus), call `lockForConfiguration()` first, and
 * `unlockForConfiguration()` when done. Writing without the lock throws `TypeError`; a value the
 * device does not support also throws `TypeError`.
 */
declare class AVCaptureDevice extends NSObject {
  private constructor();

  /**
   * The current authorization status. Reading it does not show the prompt. The media type can only
   * be `'video'`; anything else throws `TypeError`.
   */
  static authorizationStatusForMediaType(mediaType: AVMediaType): AVAuthorizationStatus;
  /**
   * Ask to use the camera. If the user has not been asked yet the system shows a prompt and it
   * resolves to whether access was granted once the user chooses; if already asked it resolves
   * right away with the earlier result. Rejects with `TypeError` when the media type is not
   * `'video'`.
   */
  static requestAccessForMediaType(mediaType: AVMediaType): Promise<boolean>;
  /** This device's default camera (rear wide angle). `null` if there is none. */
  static defaultDeviceWithMediaType(mediaType: AVMediaType): AVCaptureDevice | null;
  /**
   * Find a camera by kind and position; `null` if there is none. Omitting `mediaType` means any,
   * omitting `position` means `'unspecified'` (either side).
   */
  static defaultDeviceWithDeviceType(
    deviceType: AVCaptureDeviceType,
    options?: { mediaType?: AVMediaType | null; position?: AVCaptureDevicePosition } | null,
  ): AVCaptureDevice | null;

  /** Unique identifier of this camera; unchanged across restarts. */
  readonly uniqueID: string;
  /** Human-readable name, in the system language. */
  readonly localizedName: string;
  /** Which side of the device it is on. */
  readonly position: AVCaptureDevicePosition;

  /**
   * Acquire the right to change settings. Throws `Error` if it cannot be acquired (in use by
   * another app and the like).
   */
  lockForConfiguration(): void;
  /** Give back the right to change settings. */
  unlockForConfiguration(): void;

  /** Whether there is a torch. */
  readonly hasTorch: boolean;
  /** Whether the torch can be used right now (the system turns it off temporarily when too hot). */
  readonly isTorchAvailable: boolean;
  /** The torch. Default `'off'`. */
  torchMode: AVCaptureTorchMode;

  /** Zoom factor. 1 means no zoom; the range is between the two values below. */
  videoZoomFactor: number;
  /** The smallest zoom factor currently available. */
  readonly minAvailableVideoZoomFactor: number;
  /** The largest zoom factor currently available. */
  readonly maxAvailableVideoZoomFactor: number;
  /**
   * Zoom smoothly to `factor`. `withRate` is the speed: zooming by a factor of 2 to the power of
   * `withRate` per second. Requires the lock.
   */
  rampToVideoZoomFactor(factor: number, options: { withRate: number }): void;
  /** Stop a smooth zoom in progress. Requires the lock. */
  cancelVideoZoomRamp(): void;

  /** Focus mode. */
  focusMode: AVCaptureFocusMode;
  /** Whether this focus mode is supported. A misspelled name throws `TypeError`. */
  isFocusModeSupported(focusMode: AVCaptureFocusMode): boolean;
  /** Whether setting a focus point is supported. */
  readonly isFocusPointOfInterestSupported: boolean;
  /**
   * The focus point, as fractions from 0 to 1: (0, 0) is the top-left of the frame, (1, 1) the
   * bottom-right, in the orientation of landscape with the Home button on the right. After setting
   * it, write `focusMode` again for it to take effect.
   */
  get focusPointOfInterest(): CGPoint;
  set focusPointOfInterest(value: CGPointLike);
  /** Which distance range autofocus searches. Default `'none'`. */
  autoFocusRangeRestriction: AVCaptureAutoFocusRangeRestriction;
}

/**
 * Input of a session. `AVCaptureDeviceInput` is the only kind; this class cannot be constructed
 * with `new`.
 */
declare class AVCaptureInput extends NSObject {
  protected constructor();
}

/** An input that connects a camera to a session. */
declare class AVCaptureDeviceInput extends AVCaptureInput {
  /**
   * If the user has not been asked yet, the system shows the authorization prompt at this moment.
   * Throws `Error` if it cannot be created (no authorization, camera in use and the like); throws
   * `TypeError` if `device` is not an `AVCaptureDevice`.
   */
  constructor(device: AVCaptureDevice);
  /** Which camera it connects. */
  readonly device: AVCaptureDevice;
}

/**
 * Output of a session. `AVCaptureMetadataOutput` is the only kind; this class cannot be constructed
 * with `new`.
 */
declare class AVCaptureOutput extends NSObject {
  protected constructor();
}

/**
 * One recognized piece of metadata (a face, a human body and the like). Only the system creates it,
 * it cannot be constructed with `new`; it comes from the `detect` event. Fields are read-only;
 * writing throws.
 */
declare class AVMetadataObject {
  protected constructor();
  /** What it is. */
  readonly type: AVMetadataObjectType;
  /**
   * Position in the frame. From the `detect` event it is in fractions from 0 to 1 (landscape, Home
   * button on the right); after conversion through
   * `AVCaptureVideoPreviewLayer.transformedMetadataObjectForMetadataObject()` it is in points in
   * the layer.
   */
  readonly bounds: CGRect;
}

/** One recognized code. */
declare class AVMetadataMachineReadableCodeObject extends AVMetadataObject {
  protected constructor();
  /** The text in the code. `null` when the content is not text. */
  readonly stringValue: string | null;
  /** The four corners of the code, in the same coordinate system as `bounds`. */
  readonly corners: readonly CGPoint[];
}

/** Event object of `detect`. */
declare class AVCaptureMetadataOutputDetectEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<AVCaptureMetadataOutputDetectEvent, 'objects'>>);
  /** Everything recognized in this frame; at least one. */
  readonly objects: readonly AVMetadataObject[];
}

/** The event object for each event name on the metadata output. */
interface AVCaptureMetadataOutputEventMap {
  /**
   * Something being looked for is in the frame. Fires on every frame; dispatched on the next turn
   * (deferred), not cancelable.
   */
  'detect': AVCaptureMetadataOutputDetectEvent;
}

/**
 * Recognizes metadata such as codes and faces in the frame. Once it is added to a session,
 * `metadataObjectTypes` is set and the session is running, it dispatches `detect` whenever
 * something being looked for is in the frame.
 *
 * ```js
 * const output = new AVCaptureMetadataOutput();
 * session.addOutput(output);
 * output.metadataObjectTypes = ['qrCode'];
 * output.addEventListener('detect', (e) => console.log(e.objects[0].stringValue));
 * ```
 */
declare class AVCaptureMetadataOutput extends AVCaptureOutput {
  constructor();
  /**
   * Kinds that can be recognized right now. **Empty before being added to a session with a camera
   * input**.
   */
  readonly availableMetadataObjectTypes: AVMetadataObjectType[];
  /**
   * Kinds to recognize. Defaults to an empty array (recognize nothing). Writing a kind not in
   * `availableMetadataObjectTypes` throws `TypeError`.
   */
  metadataObjectTypes: AVMetadataObjectType[];
  /**
   * Only search this part of the frame, in fractions from 0 to 1 (landscape, Home button on the
   * right). Defaults to the whole frame, `(0, 0, 1, 1)`. To convert from layer coordinates use
   * `AVCaptureVideoPreviewLayer.metadataOutputRectOfInterestForRect()`.
   */
  get rectOfInterest(): CGRect;
  set rectOfInterest(value: CGRectLike);

  addEventListener<K extends keyof AVCaptureMetadataOutputEventMap>(
    type: K,
    callback: ((event: AVCaptureMetadataOutputEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are custom events: `dispatchEvent` is public API, and JS can dispatch its own
   * events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof AVCaptureMetadataOutputEventMap>(
    type: K,
    callback: ((event: AVCaptureMetadataOutputEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

/** Event object of `interrupt`. */
declare class AVCaptureSessionInterruptEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<AVCaptureSessionInterruptEvent, 'reason'>>);
  /** Why it was interrupted. `null` when the system does not say. */
  readonly reason: AVCaptureSessionInterruptionReason | null;
}

/** Event object of `runtimeerror`. */
declare class AVCaptureSessionRuntimeErrorEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<AVCaptureSessionRuntimeErrorEvent, 'error'>>);
  /**
   * The error from the system: `message` is the description, `code` and `domain` are the original
   * values.
   */
  readonly error: NSError;
}

/** The event object for each event name on the session. */
interface AVCaptureSessionEventMap {
  /** The preview started. */
  'start': Event;
  /** It stopped (including when the system stopped it). */
  'stop': Event;
  /** It was interrupted. */
  'interrupt': AVCaptureSessionInterruptEvent;
  /** The interruption ended. */
  'interruptend': Event;
  /** An error occurred during preview. */
  'runtimeerror': AVCaptureSessionRuntimeErrorEvent;
}

/**
 * A capture session: connects inputs (the camera) to outputs (metadata recognition, the preview
 * layer).
 *
 * Inputs and outputs added to it are held by the session; you do not need to keep references
 * yourself.
 */
declare class AVCaptureSession extends NSObject {
  constructor();

  /** Whether this input can be added (the same camera cannot be added twice and the like). */
  canAddInput(input: AVCaptureInput): boolean;
  /** Add an input. Throws `TypeError` if it cannot be added (`canAddInput()` is `false`). */
  addInput(input: AVCaptureInput): void;
  removeInput(input: AVCaptureInput): void;
  /** Whether this output can be added. */
  canAddOutput(output: AVCaptureOutput): boolean;
  /** Add an output. Throws `TypeError` if it cannot be added (`canAddOutput()` is `false`). */
  addOutput(output: AVCaptureOutput): void;
  removeOutput(output: AVCaptureOutput): void;
  /** The current inputs. Each read returns a new array. */
  readonly inputs: AVCaptureInput[];
  /** The current outputs. Each read returns a new array. */
  readonly outputs: AVCaptureOutput[];

  /**
   * Quality preset. Default `'high'`. Throws `TypeError` if the current input does not support that
   * preset.
   */
  sessionPreset: AVCaptureSessionPreset;
  /**
   * Whether this preset can be set now: depends on the connected camera and outputs. A misspelled
   * name throws `TypeError`.
   */
  canSetSessionPreset(preset: AVCaptureSessionPreset): boolean;

  /** Start a group of changes: changes up to `commitConfiguration()` take effect at once. */
  beginConfiguration(): void;
  /** Apply the changes since `beginConfiguration()` at once. */
  commitConfiguration(): void;

  /**
   * Start the preview. Starts in the background and resolves once started (takes a few hundred
   * milliseconds). If it fails to start it does not reject: the system reports the reason through
   * the `runtimeerror` event, and `isRunning` stays `false`.
   */
  startRunning(): Promise<void>;
  /** Stop the preview. Stops in the background and resolves once stopped. */
  stopRunning(): Promise<void>;
  /** Whether the preview is running. */
  readonly isRunning: boolean;
  /**
   * Whether it is currently interrupted (an incoming call, the app going to the background and the
   * like).
   */
  readonly isInterrupted: boolean;

  addEventListener<K extends keyof AVCaptureSessionEventMap>(
    type: K,
    callback: ((event: AVCaptureSessionEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are custom events: `dispatchEvent` is public API, and JS can dispatch its own
   * events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof AVCaptureSessionEventMap>(
    type: K,
    callback: ((event: AVCaptureSessionEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

/**
 * A layer that shows the preview. Put it in a view's layer and set its `frame`.
 *
 * ```js
 * const preview = new AVCaptureVideoPreviewLayer(session);
 * preview.videoGravity = 'resizeAspectFill';
 * preview.frame = view.bounds;
 * view.layer.addSublayer(preview);
 * ```
 */
declare class AVCaptureVideoPreviewLayer extends CALayer {
  /** Throws `TypeError` if `session` is not an `AVCaptureSession`. */
  constructor(session: AVCaptureSession);
  /** Which session's preview to show. */
  session: AVCaptureSession | null;
  /** How the preview fills the layer. Default `'resizeAspect'`. */
  videoGravity: AVLayerVideoGravity;
  /**
   * Convert an object from the `detect` event into coordinates in this layer (`bounds` and
   * `corners` in points); `null` if it cannot be converted. Throws `TypeError` if the argument did
   * not come from a `detect` event.
   */
  transformedMetadataObjectForMetadataObject(metadataObject: AVMetadataObject): AVMetadataObject | null;
  /**
   * Convert a rectangle in the layer into the fractions used by
   * `AVCaptureMetadataOutput.rectOfInterest`.
   */
  metadataOutputRectOfInterestForRect(rect: CGRectLike): CGRect;
  /** Convert a point in the layer into the fractions used by `focusPointOfInterest`. */
  captureDevicePointOfInterestForPoint(point: CGPointLike): CGPoint;
  /**
   * The reverse: convert the fractions used by `focusPointOfInterest` into a point in the layer.
   */
  pointForCaptureDevicePointOfInterest(point: CGPointLike): CGPoint;
}
