// Type definitions for @nacrejs/core-location.
//
// Location is a capability package: **without this package installed, these types do not exist**,
// and the global has no CLLocationManager and related classes either: they do not exist in the
// editor, tsc reports an error if you use them, matching the runtime.
//
// To use them, add this line at the top of your entry file:
//
//     /// <reference types="@nacrejs/core-location" />
//
// NSObject, Event and EventListener used here are global types declared by @nacrejs/types. **This
// file does not reference it itself**: an entry file using Nacre already references @nacrejs/types;
// a triple-slash reference here would make TypeScript fail to find it (TS2688, observed in
// practice) when the package is linked in through file: or a workspace. The relationship between
// the two packages is stated in peerDependencies.

// Location: CLLocationManager, only "while using the app" location.
//
// Always-on location, background location, geofencing and the compass are not implemented; the
// class has no such members.

/**
 * The user's decision on "can this app use location".
 *
 * - `'notDetermined'`: the user has not been asked yet
 * - `'restricted'`: a restriction on the device does not allow it (parental controls and the like);
 *   the user cannot change it
 * - `'denied'`: the user declined, or location services are off for the whole system
 * - `'authorizedWhenInUse'`: location allowed while using the app
 * - `'authorizedAlways'`: allowed at any time. This package does not request it, but it can be read
 *   when the user changed it to "Always" in system settings
 */
type CLAuthorizationStatus =
  | 'notDetermined' | 'restricted' | 'denied' | 'authorizedAlways' | 'authorizedWhenInUse';

/**
 * Whether the user granted precise or approximate location.
 *
 * - `'fullAccuracy'`: precise location
 * - `'reducedAccuracy'`: approximate location: off by several kilometers, and updated less often
 */
type CLAccuracyAuthorization = 'fullAccuracy' | 'reducedAccuracy';

/**
 * How accurate you want it. In meters, or one of three names:
 *
 * - `'best'`: the best accuracy the device can give. The default
 * - `'bestForNavigation'`: more accurate than `'best'`, meant for navigation, uses more power
 * - `'reduced'`: only an approximate location
 *
 * Write common levels as numbers directly: `10`, `100`, `1000`, `3000`.
 */
type CLLocationAccuracy = number | 'best' | 'bestForNavigation' | 'reduced';

/** How far to move before reporting. In meters; `'none'` reports every movement, the default. */
type CLLocationDistanceFilter = number | 'none';

/** The three location events. */
type CLLocationManagerEventType = 'locationupdate' | 'locationerror' | 'authorizationchange';

/**
 * Latitude and longitude, in degrees. North and east are positive, south and west negative.
 *
 * Fields are read-only; writing throws.
 */
declare class CLLocationCoordinate2D {
  constructor(latitude: number, longitude: number);
  /** Latitude, in degrees. */
  readonly latitude: number;
  /** Longitude, in degrees. */
  readonly longitude: number;
}

/** Where a location came from. */
interface CLLocationSourceInformation {
  /**
   * This location was simulated by software (a location set in the simulator, a location changed by
   * developer tools).
   */
  readonly isSimulatedBySoftware: boolean;
  /** This location came from an external accessory (car system, external GPS receiver). */
  readonly isProducedByAccessory: boolean;
}

/**
 * A location: where, how accurate, when it was measured.
 *
 * Only the system creates it, it cannot be constructed with `new`: it comes from
 * `manager.location`, `requestLocation()` and the `locationupdate` event. Fields are read-only;
 * writing throws.
 *
 * The six accuracy, speed and course values are `null` when the system cannot measure them; when
 * altitude cannot be measured, both altitudes and `verticalAccuracy` are `null` together.
 */
declare class CLLocation {
  private constructor();
  /** Latitude and longitude. */
  readonly coordinate: CLLocationCoordinate2D;
  /**
   * Altitude in meters, relative to mean sea level. `null` when the system cannot measure altitude.
   */
  readonly altitude: number | null;
  /**
   * Altitude in meters, relative to the WGS 84 ellipsoid. `null` when the system cannot measure
   * altitude.
   */
  readonly ellipsoidalAltitude: number | null;
  /**
   * Error radius of the latitude and longitude, in meters: the true location is within the circle
   * centered on `coordinate` with this radius. `null` means the latitude and longitude of this
   * location are invalid.
   */
  readonly horizontalAccuracy: number | null;
  /**
   * Altitude error in meters. `null` means the altitude is invalid, and then both altitudes are
   * `null` too.
   */
  readonly verticalAccuracy: number | null;
  /** Speed in meters per second. `null` when it cannot be measured. */
  readonly speed: number | null;
  /** Speed error in meters per second. `null` means the speed is invalid. */
  readonly speedAccuracy: number | null;
  /**
   * Direction of travel in degrees: due north is 0, increasing clockwise, range 0 to 359.9. `null`
   * when not moving.
   */
  readonly course: number | null;
  /** Course error in degrees. `null` means the course is invalid. */
  readonly courseAccuracy: number | null;
  /** When this location was measured. Each read returns a new `Date`. */
  readonly timestamp: Date;
  /** Where this location came from. `null` when the system does not say. */
  readonly sourceInformation: CLLocationSourceInformation | null;
}

/**
 * The error when location fails: what `requestLocation()` and `requestWhenInUseAuthorization()`
 * reject with, and also what the `locationerror` event carries.
 *
 * Meanings the Web has a name for are a `DOMException`, with the system's original value on `cause`
 * (an `NSError` whose `domain` is `'kCLErrorDomain'`); those raised by the runtime itself
 * (`AbortError` and `InvalidStateError`) have no `cause`:
 *
 * - `'NotAllowedError'`: not authorized
 * - `'NetworkError'`: a network problem
 * - `'AbortError'`: `requestLocation()` was canceled by `startUpdatingLocation()` or
 *   `stopUpdatingLocation()`
 * - `'InvalidStateError'`: this cannot be done right now (a one-shot request during continuous
 *   updates, requesting authorization while the app is in the background, the usage description
 *   missing from Info.plist)
 *
 * iOS-specific ones are an `NSError`, with `domain` and `code` the system's original values:
 *
 * - `'LocationUnknownError'`: the location cannot be determined at this moment. During continuous
 *   updates the system keeps trying
 * - `'NSError'`: another error from the system; look at `code`
 */
type CLLocationError =
  | (DOMException & {
      readonly name: 'NotAllowedError' | 'NetworkError' | 'AbortError' | 'InvalidStateError';
      readonly cause?: NSError;
    })
  | (NSError & { readonly name: 'LocationUnknownError' | 'NSError' });

/** Event object of `locationupdate`. */
declare interface CLLocationUpdateEvent extends Event {
  /**
   * The locations reported this time, at least one, oldest first, **the last one is the latest**.
   * The system sometimes batches several locations into one report.
   */
  readonly locations: CLLocation[];
}

/** Event object of `locationerror`. */
declare interface CLLocationErrorEvent extends Event {
  readonly error: CLLocationError;
}

/**
 * The entry point for location: asking the user for authorization, getting a location, receiving
 * location updates.
 *
 * ```js
 * const manager = new CLLocationManager();
 * const status = await manager.requestWhenInUseAuthorization();
 * if (status === 'authorizedWhenInUse') {
 *   const here = await manager.requestLocation();
 *   console.log(here.coordinate.latitude, here.coordinate.longitude);
 * }
 * ```
 *
 * An app using it must write `NSLocationWhenInUseUsageDescription` in `ios.infoPlist` of
 * `nacre.config.json`; without it, generating the project reports an error.
 */
declare class CLLocationManager extends NSObject {
  constructor();

  /**
   * The current authorization status. Reading it does not show the prompt. When it changes there is
   * an `authorizationchange` event.
   */
  readonly authorizationStatus: CLAuthorizationStatus;
  /**
   * Whether the user granted precise or approximate location. Changes also fire
   * `authorizationchange`.
   */
  readonly accuracyAuthorization: CLAccuracyAuthorization;
  /**
   * Request "while using the app" location.
   *
   * If the user has not been asked yet the system shows a prompt and it resolves to the new status
   * once the user chooses. If already asked (whatever the answer) it resolves to the current status
   * right away without prompting again: the system asks each app only once; after that only the
   * user can change it in system settings.
   *
   * Rejects when the app is in the background or Info.plist lacks
   * `NSLocationWhenInUseUsageDescription`, with `name` `'InvalidStateError'`.
   */
  requestWhenInUseAuthorization(): Promise<CLAuthorizationStatus>;

  /** How accurate you want it. More accurate uses more power and takes longer. Default `'best'`. */
  desiredAccuracy: CLLocationAccuracy;
  /**
   * How far to move before a new location is reported. Only affects continuous updates. Default
   * `'none'`.
   */
  distanceFilter: CLLocationDistanceFilter;

  /**
   * The most recent location. `null` if there has been no fix yet, or without authorization.
   * Each read returns a new `CLLocation`.
   */
  readonly location: CLLocation | null;
  /**
   * Start continuous updates: locations arrive through the `locationupdate` event until
   * `stopUpdatingLocation()`.
   *
   * Does not throw without authorization; the system reports `'NotAllowedError'` through the
   * `locationerror` event. From start to stop, the runtime holds this object for you, so you do not
   * need to keep a reference.
   */
  startUpdatingLocation(): void;
  /**
   * Stop continuous updates. A pending `requestLocation()` is canceled too. Calling it when not
   * updating has no effect.
   */
  stopUpdatingLocation(): void;
  /**
   * Get the location once. The system locates according to `desiredAccuracy`, usually taking a few
   * seconds.
   *
   * Rejects when: not authorized (`'NotAllowedError'`), the location cannot be determined
   * (`'LocationUnknownError'`), continuous updates are running (`'InvalidStateError'`), or canceled
   * by `startUpdatingLocation()` or `stopUpdatingLocation()` (`'AbortError'`).
   */
  requestLocation(): Promise<CLLocation>;

  addEventListener(
    type: 'locationupdate',
    callback: EventListener<CLLocationUpdateEvent> | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(
    type: 'locationerror',
    callback: EventListener<CLLocationErrorEvent> | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(
    type: 'authorizationchange',
    callback: EventListener | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * When the event name is a variable (one of the three), this overload applies and the event
   * object is typed as the widest, `Event`.
   */
  addEventListener(
    type: CLLocationManagerEventType,
    callback: EventListener | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener(
    type: 'locationupdate',
    callback: EventListener<CLLocationUpdateEvent> | null,
  ): void;
  removeEventListener(
    type: 'locationerror',
    callback: EventListener<CLLocationErrorEvent> | null,
  ): void;
  removeEventListener(type: 'authorizationchange', callback: EventListener | null): void;
  removeEventListener(type: CLLocationManagerEventType, callback: EventListener | null): void;
}
