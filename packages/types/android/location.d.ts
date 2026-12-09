// Location while the App is in use: application.locationManager (LocationManager), the ALocation
// value and LocationChangeEvent. Uses the system's own location service, not Google Play services.
//
// The runtime permissions are android.permission.ACCESS_COARSE_LOCATION and
// android.permission.ACCESS_FINE_LOCATION: declare them in "permissions" in nacre.config.json and
// ask with activity.requestPermissions(). Without them the synchronous methods throw, and
// getCurrentLocation() rejects with, a NotAllowedError DOMException.

/** How to trade accuracy for power. */
type LocationQuality = 'highAccuracy' | 'balancedPowerAccuracy' | 'lowPower';

/** A point: anything with `latitude` and `longitude` in degrees. */
interface LocationPoint {
  latitude: number;
  longitude: number;
}

interface ALocationInit {
  /** Defaults to `null`. */
  provider?: string | null;
  /** Degrees. Defaults to 0. Not a finite number is a `TypeError`. */
  latitude?: number;
  /** Degrees. Defaults to 0. */
  longitude?: number;
  /** Milliseconds since 1970. Defaults to 0. */
  time?: number;
  elapsedRealtime?: number | null;
  altitude?: number | null;
  accuracy?: number | null;
  verticalAccuracy?: number | null;
  bearing?: number | null;
  bearingAccuracy?: number | null;
  speed?: number | null;
  speedAccuracy?: number | null;
  elapsedRealtimeUncertainty?: number | null;
  mslAltitude?: number | null;
  mslAltitudeAccuracy?: number | null;
  /** Defaults to `false`. */
  isMock?: boolean;
}

/** The result of `ALocation.distanceBetween()`. */
interface LocationDistance {
  /** Meters. */
  distance: number;
  /** Degrees east of true north, at the start. */
  initialBearing: number;
  /** Degrees east of true north, at the end. */
  finalBearing: number;
}

/**
 * A position, Java's `Location` (the Web's `Location` has the name). Frozen; every member is
 * read-only. What Java says with `hasXxx()` is `null` here.
 */
declare class ALocation {
  constructor(init?: ALocationInit);
  /** Which provider gave it (`'gps'`…), or `null`. */
  readonly provider: string | null;
  /** Degrees. */
  readonly latitude: number;
  /** Degrees. */
  readonly longitude: number;
  /** When it was fixed, in milliseconds since 1970 (UTC). */
  readonly time: number;
  /** When it was fixed, in milliseconds on the `performance.now()` clock. */
  readonly elapsedRealtime: number | null;
  /** Meters above the WGS84 ellipsoid. */
  readonly altitude: number | null;
  /** Horizontal accuracy, meters (68% confidence). */
  readonly accuracy: number | null;
  /** Meters. */
  readonly verticalAccuracy: number | null;
  /** Degrees east of true north. */
  readonly bearing: number | null;
  /** Degrees. */
  readonly bearingAccuracy: number | null;
  /** Meters per second. */
  readonly speed: number | null;
  /** Meters per second. */
  readonly speedAccuracy: number | null;
  /** Milliseconds. */
  readonly elapsedRealtimeUncertainty: number | null;
  /** Meters above mean sea level. Android 14 and later; missing on older systems. */
  readonly mslAltitude?: number | null;
  /** Meters. Android 14 and later; missing on older systems. */
  readonly mslAltitudeAccuracy?: number | null;
  /** The position came from a test provider or a mock location App. */
  readonly isMock: boolean;
  /** Meters to `dest`, on the WGS84 ellipsoid. */
  distanceTo(dest: LocationPoint): number;
  /** Degrees east of true north, at this point, toward `dest`. */
  bearingTo(dest: LocationPoint): number;
  /** The distance and bearings between two points, on the WGS84 ellipsoid. */
  static distanceBetween(start: LocationPoint, end: LocationPoint): LocationDistance;
}

interface LocationChangeEventInit extends EventInit {
  /** Required. */
  provider: string;
  /** Defaults to `[]`. Not `ALocation`s is a `TypeError`. */
  locations?: Iterable<ALocation>;
}

/** New positions from a provider the App asked for updates from. */
declare class LocationChangeEvent extends Event {
  /** `init.provider` is required, otherwise `TypeError`. */
  constructor(type: string, init: LocationChangeEventInit);
  readonly provider: string;
  /** Oldest first; more than one when the system delivers a batch. Frozen. */
  readonly locations: readonly ALocation[];
}

/** The event object for each event name on the location manager. */
interface LocationManagerEventMap {
  /** New positions. Dispatched on the next turn, not cancelable. */
  'locationchange': LocationChangeEvent;
  /** The system's location setting was switched. Dispatched on the next turn. */
  'locationenabledchange': Event;
  /** A provider was turned on or off. Dispatched on the next turn. */
  'providerschange': Event;
}

interface LocationUpdateRequest {
  /** Milliseconds between updates. Required (`null` is 0); negative is a `RangeError`. */
  interval: number;
  /** Meters the position must move for an update. Defaults to 0. */
  minUpdateDistance?: number;
  /** Defaults to `'balancedPowerAccuracy'`. Android 12 and later. */
  quality?: LocationQuality;
  /** The shortest time between updates, milliseconds; `null` is `interval`. Android 12 and later. */
  minUpdateInterval?: number | null;
  /** Stop after this many updates; `null` is no limit. Android 12 and later. */
  maxUpdates?: number | null;
  /** Stop after this many milliseconds; `null` is never. Android 12 and later. */
  duration?: number | null;
  /** How long updates may be held back to come as a batch, milliseconds. Defaults to 0. Android 12 and later. */
  maxUpdateDelay?: number;
}

/** The system's location service. There is one; use `application.locationManager`. */
declare class LocationManager extends EventTarget {
  /** Only the runtime provides it; use `application.locationManager`. */
  private constructor();
  /** `'gps'`. */
  static readonly GPS_PROVIDER: string;
  /** `'network'`. */
  static readonly NETWORK_PROVIDER: string;
  /** `'passive'`: only positions other Apps asked for. */
  static readonly PASSIVE_PROVIDER: string;
  /** `'fused'`. Android 12 and later; missing on Android 11. */
  static readonly FUSED_PROVIDER?: string;
  /** The system's location setting. Asks the system on every read. */
  readonly isLocationEnabled: boolean;
  /** The providers' names. `enabledOnly` defaults to `false`. Frozen. */
  getProviders(options?: { enabledOnly?: boolean }): readonly string[];
  /**
   * Whether the system has this provider at all. An empty name is a `TypeError`. Android 12 and
   * later; missing on Android 11.
   */
  hasProvider?(provider: string): boolean;
  /** Whether this provider is on. A provider the system does not have is a `TypeError`. */
  isProviderEnabled(provider: string): boolean;
  /**
   * The last position this provider had, possibly old, or `null`. Throws a `NotAllowedError`
   * `DOMException` without the location permission.
   */
  getLastKnownLocation(provider: string): ALocation | null;
  /**
   * Asks the provider for a fresh position. Fulfills with `null` when none came. `quality` and
   * `duration` (milliseconds) are Android 12 and later: given on Android 11, a `NotSupportedError`
   * `DOMException` is thrown. Rejects with a `NotAllowedError` `DOMException` without the location
   * permission; an aborted `signal` rejects with `signal.reason`.
   */
  getCurrentLocation(
    provider: string,
    options?: { signal?: AbortSignal; quality?: LocationQuality; duration?: number },
  ): Promise<ALocation | null>;
  /**
   * Starts updates from this provider: `locationchange` on this manager. Asking again for the same
   * provider changes the request. On Android 11 only `interval` and `minUpdateDistance` can be
   * given; anything else throws a `NotSupportedError` `DOMException`. Throws a `NotAllowedError`
   * `DOMException` without the location permission.
   */
  requestLocationUpdates(provider: string, request: LocationUpdateRequest): void;
  /** Stops updates from this provider. Does nothing when there are none. */
  removeUpdates(provider: string): void;

  addEventListener<K extends keyof LocationManagerEventMap>(
    type: K,
    callback: ((event: LocationManagerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /** Custom events: names the runtime does not know are JS's own events, dispatched with `dispatchEvent`. */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof LocationManagerEventMap>(
    type: K,
    callback: ((event: LocationManagerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface Application {
  /** The system's location service. The same object on each read. */
  readonly locationManager: LocationManager;
}
