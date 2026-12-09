// Location: application.locationManager (LocationManager), the ALocation value and
// LocationChangeEvent. The native side is LocationDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. application.locationManager is added to the existing Application
// (21-application.js) without changing that file.
//
// - LocationManager is one per process and cannot be constructed with new. The provider names are
//   Java's static constants. Arguments are checked on the spot (a provider the system does not have
//   is a TypeError); without the location permission the synchronous methods throw NotAllowedError
//   and getCurrentLocation rejects with it. Options only Android 12 has (quality, duration, the
//   update limits) are NotSupportedError on Android 11.
// - Positions arrive as locationchange (LocationChangeEvent: provider, locations) on the manager,
//   dispatched on the next turn: native sends them as @locationchange with plain JSON, and they are
//   turned into ALocation values here. locationenabledchange and providerschange are plain Events;
//   native registers for them while someone listens.
// - ALocation is Java's Location (the Web's Location has the name). It is a frozen value; what Java
//   says with hasXxx() is null here. elapsedRealtime is on the performance.now() clock: native
//   gives milliseconds on the monotonic clock and the difference between the two clocks' zero
//   points is measured once. distanceTo, bearingTo and
//   ALocation.distanceBetween only compute on values, so they are done here with Java's formula
//   (Vincenty's on the WGS84 ellipsoid), giving the same float results.
(function (ctx) {
  'use strict';

  const {
    Application,
    Event,
    addEventListenerOn,
    application,
    define,
    defineEventClass,
    defineNativeClass,
    describeValue,
    dispatchEventOn,
    enumArgument,
    eventClasses,
    kSubscribe,
    nativeCall,
    nativeCallAsync,
    nativeCallObject,
    nativeClassCallValue,
    nativeGet,
    nativeOnly,
    removeEventListenerOn,
    subscribeNative,
    toInteger,
    toText,
    toTextOrNull,
  } = ctx;

  const hasSdk = (level) => nativeClassCallValue('@build', 'hasSdk', [level]) === true;
  const sdk31 = hasSdk(31);
  const sdk34 = hasSdk(34);
  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const failed = (method, on) => "Failed to execute '" + method + "' on '" + on + "'";

  function requireArguments(count, needed, method, on) {
    if (count < needed) {
      throw new TypeError(failed(method, on) + ': ' + needed + ' argument' + (needed > 1 ? 's' : '') +
                          ' required, but only ' + count + ' present.');
    }
  }

  // Errors native gives back as { '@error': { name, message, exception, detail } }: a DOMException
  // whose cause is an Error named after the Java exception
  function settled(result) {
    if (result !== null && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, '@error')) {
      const { name, message, exception, detail } = result['@error'];
      const error = new ctx.DOMException(message, name);
      const cause = new Error(detail);
      define(cause, 'name', exception);
      define(error, 'cause', cause);
      throw error;
    }
    return result;
  }

  // The difference between the monotonic clock native reads and performance.now(), measured once
  let clockOffset = null;
  function perfOf(monotonicMs) {
    if (clockOffset === null) {
      const before = globalThis.performance.now();
      const now = nativeClassCallValue('@location', 'monotonicNow', []);
      const after = globalThis.performance.now();
      clockOffset = now - (before + after) / 2;
    }
    return monotonicMs - clockOffset;
  }

  // ---- ALocation ----

  function finite(v, what) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(what + ' must be a finite number, got ' + describeValue(v));
    return n;
  }
  // A member that can be absent: undefined and null give null
  const optional = (v, what) => (v == null ? null : finite(v, what));

  const OPTIONAL = ['altitude', 'accuracy', 'verticalAccuracy', 'bearing', 'bearingAccuracy', 'speed',
                    'speedAccuracy', 'elapsedRealtimeUncertainty', 'elapsedRealtime'];
  if (sdk34) OPTIONAL.push('mslAltitude', 'mslAltitudeAccuracy');

  class ALocation {
    #provider;
    #latitude;
    #longitude;
    #time;
    #isMock;
    #optional;

    constructor(init) {
      const what = "Failed to construct 'ALocation'";
      const o = init == null ? {} : init;
      if (!isObject(o)) throw new TypeError(what + ': init must be an object, got ' + describeValue(init));
      this.#provider = toTextOrNull(o.provider);
      this.#latitude = o.latitude === undefined ? 0 : finite(o.latitude, what + ': init.latitude');
      this.#longitude = o.longitude === undefined ? 0 : finite(o.longitude, what + ': init.longitude');
      this.#time = o.time === undefined ? 0 : finite(o.time, what + ': init.time');
      this.#isMock = Boolean(o.isMock);
      const values = Object.create(null);
      for (const key of OPTIONAL) values[key] = optional(o[key], what + ': init.' + key);
      this.#optional = values;
      Object.freeze(this);
    }

    get provider() { return this.#provider; }
    // Degrees
    get latitude() { return this.#latitude; }
    get longitude() { return this.#longitude; }
    // When the position was taken: milliseconds since 1970 (UTC)
    get time() { return this.#time; }
    // When the position was taken, on the performance.now() clock (milliseconds), or null
    get elapsedRealtime() { return this.#optional.elapsedRealtime; }
    // Meters above the WGS84 ellipsoid
    get altitude() { return this.#optional.altitude; }
    // Horizontal accuracy, meters
    get accuracy() { return this.#optional.accuracy; }
    get verticalAccuracy() { return this.#optional.verticalAccuracy; }
    // Degrees east of true north
    get bearing() { return this.#optional.bearing; }
    get bearingAccuracy() { return this.#optional.bearingAccuracy; }
    // Meters per second
    get speed() { return this.#optional.speed; }
    get speedAccuracy() { return this.#optional.speedAccuracy; }
    // Milliseconds
    get elapsedRealtimeUncertainty() { return this.#optional.elapsedRealtimeUncertainty; }
    // Meters above mean sea level (Android 14 and later)
    get mslAltitude() { return this.#optional.mslAltitude ?? null; }
    get mslAltitudeAccuracy() { return this.#optional.mslAltitudeAccuracy ?? null; }
    // Whether the position came from a test or mock provider
    get isMock() { return this.#isMock; }

    // Meters from this position to dest
    distanceTo(dest) {
      requireArguments(arguments.length, 1, 'distanceTo', 'ALocation');
      const d = point(dest, failed('distanceTo', 'ALocation'));
      return computeDistanceAndBearing(this.#latitude, this.#longitude, d.latitude, d.longitude).distance;
    }

    // Degrees east of true north, toward dest, at the start of the shortest path (-180 to 180)
    bearingTo(dest) {
      requireArguments(arguments.length, 1, 'bearingTo', 'ALocation');
      const d = point(dest, failed('bearingTo', 'ALocation'));
      return computeDistanceAndBearing(this.#latitude, this.#longitude, d.latitude, d.longitude).initialBearing;
    }

    // { distance, initialBearing, finalBearing } between two positions (Java fills a float[])
    static distanceBetween(start, end) {
      requireArguments(arguments.length, 2, 'distanceBetween', 'ALocation');
      const what = failed('distanceBetween', 'ALocation');
      const s = point(start, what);
      const e = point(end, what);
      return computeDistanceAndBearing(s.latitude, s.longitude, e.latitude, e.longitude);
    }
  }
  // Older systems do not have the height above mean sea level
  if (!sdk34) {
    delete ALocation.prototype.mslAltitude;
    delete ALocation.prototype.mslAltitudeAccuracy;
  }
  define(globalThis, 'ALocation', ALocation);

  // Anything with a finite latitude and longitude
  function point(v, what) {
    if (!isObject(v)) throw new TypeError(what + ': expected an object with latitude and longitude, got ' + describeValue(v));
    return { latitude: finite(v.latitude, what + ': latitude'), longitude: finite(v.longitude, what + ': longitude') };
  }

  // Java's Location.computeDistanceAndBearing: Vincenty's inverse formula on WGS84, results as
  // floats
  const f32 = Math.fround;
  function computeDistanceAndBearing(lat1Deg, lon1Deg, lat2Deg, lon2Deg) {
    const MAXITERS = 20;
    const lat1 = lat1Deg * Math.PI / 180.0;
    const lat2 = lat2Deg * Math.PI / 180.0;
    const lon1 = lon1Deg * Math.PI / 180.0;
    const lon2 = lon2Deg * Math.PI / 180.0;
    const a = 6378137.0;
    const b = 6356752.3142;
    const f = (a - b) / a;
    const aSqMinusBSqOverBSq = (a * a - b * b) / (b * b);
    const l = lon2 - lon1;
    let aA = 0.0;
    const u1 = Math.atan((1.0 - f) * Math.tan(lat1));
    const u2 = Math.atan((1.0 - f) * Math.tan(lat2));
    const cosU1 = Math.cos(u1);
    const cosU2 = Math.cos(u2);
    const sinU1 = Math.sin(u1);
    const sinU2 = Math.sin(u2);
    const cosU1cosU2 = cosU1 * cosU2;
    const sinU1sinU2 = sinU1 * sinU2;
    let sigma = 0.0;
    let deltaSigma = 0.0;
    let cosSigma = 0.0;
    let sinSigma = 0.0;
    let cosLambda = 0.0;
    let sinLambda = 0.0;
    let lambda = l;
    for (let iter = 0; iter < MAXITERS; iter++) {
      const lambdaOrig = lambda;
      cosLambda = Math.cos(lambda);
      sinLambda = Math.sin(lambda);
      const t1 = cosU2 * sinLambda;
      const t2 = cosU1 * sinU2 - sinU1 * cosU2 * cosLambda;
      const sinSqSigma = t1 * t1 + t2 * t2;
      sinSigma = Math.sqrt(sinSqSigma);
      cosSigma = sinU1sinU2 + cosU1cosU2 * cosLambda;
      sigma = Math.atan2(sinSigma, cosSigma);
      const sinAlpha = (sinSigma === 0) ? 0.0 : cosU1cosU2 * sinLambda / sinSigma;
      const cosSqAlpha = 1.0 - sinAlpha * sinAlpha;
      const cos2SM = (cosSqAlpha === 0) ? 0.0 : cosSigma - 2.0 * sinU1sinU2 / cosSqAlpha;
      const uSquared = cosSqAlpha * aSqMinusBSqOverBSq;
      aA = 1 + (uSquared / 16384.0) * (4096.0 + uSquared * (-768 + uSquared * (320.0 - 175.0 * uSquared)));
      const bB = (uSquared / 1024.0) * (256.0 + uSquared * (-128.0 + uSquared * (74.0 - 47.0 * uSquared)));
      const cC = (f / 16.0) * cosSqAlpha * (4.0 + f * (4.0 - 3.0 * cosSqAlpha));
      const cos2SMSq = cos2SM * cos2SM;
      deltaSigma = bB * sinSigma * (cos2SM + (bB / 4.0) * (cosSigma * (-1.0 + 2.0 * cos2SMSq) -
                   (bB / 6.0) * cos2SM * (-3.0 + 4.0 * sinSigma * sinSigma) * (-3.0 + 4.0 * cos2SMSq)));
      lambda = l + (1.0 - cC) * f * sinAlpha *
               (sigma + cC * sinSigma * (cos2SM + cC * cosSigma * (-1.0 + 2.0 * cos2SM * cos2SM)));
      const delta = (lambda - lambdaOrig) / lambda;
      if (Math.abs(delta) < 1.0e-12) break;
    }
    const toDegrees = f32(180.0 / Math.PI);
    const distance = f32(b * aA * (sigma - deltaSigma));
    const initialBearing = f32(f32(Math.atan2(cosU2 * sinLambda, cosU1 * sinU2 - sinU1 * cosU2 * cosLambda)) * toDegrees);
    const finalBearing = f32(f32(Math.atan2(cosU1 * sinLambda, -sinU1 * cosU2 + cosU1 * sinU2 * cosLambda)) * toDegrees);
    return { distance, initialBearing, finalBearing };
  }

  // Native's JSON -> an ALocation
  function locationOf(raw) {
    const init = { ...raw };
    if (raw.elapsedRealtime !== undefined) init.elapsedRealtime = perfOf(raw.elapsedRealtime);
    return new ALocation(init);
  }

  // ---- Events ----

  const LocationChangeEvent = defineEventClass('LocationChangeEvent', Event, {
    provider: ['string', undefined],
    locations: [(v, what) => {
      if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') {
        throw new TypeError(what + ' must be an array of ALocation, got ' + describeValue(v));
      }
      const list = Array.from(v);
      for (const l of list) {
        if (!(l instanceof ALocation)) throw new TypeError(what + ' must be an array of ALocation, got ' + describeValue(l));
      }
      return Object.freeze(list);
    }, () => Object.freeze([])],
  }, {
    check(o, ctorName) {
      if (o.provider === undefined) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.provider is required");
      }
    },
  });

  // The internal notice native sends on the manager: not on the global object
  class LocationNotice extends Event {
    constructor(type, init) {
      super(type, init);
      this.provider = init.provider;
      this.locations = init.locations;
    }
  }
  eventClasses.set('@LocationNotice', LocationNotice);

  // ---- LocationManager ----

  let constants = null;
  const constant = (name) => {
    if (constants === null) constants = nativeClassCallValue('@location', 'constants', []);
    return constants[name];
  };

  // A provider the system has: a non-empty string in getProviders()
  function providerArgument(manager, v, what) {
    const name = toText(v);
    if (name === '') throw new TypeError(what + ': the provider name is empty');
    const known = nativeCall(manager, 'getProviders', [false]);
    if (!known.includes(name)) {
      throw new TypeError(what + ': there is no provider named ' + JSON.stringify(name) + '; this device has: ' +
                          known.join(' / '));
    }
    return name;
  }

  function optionsObject(options, what) {
    const o = options == null ? {} : options;
    if (!isObject(o)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
    return o;
  }

  // An integer option that is null or at least min
  function integerOption(v, what, min) {
    if (v == null) return null;
    const n = toInteger(v, what);
    if (n < min) throw new RangeError(what + ' must be at least ' + min + ', got ' + n);
    return n;
  }

  function notOnAndroid11(o, names, what) {
    if (sdk31) return;
    for (const name of names) {
      if (o[name] !== undefined) {
        throw new ctx.DOMException(what + ': ' + name + ' needs Android 12 or later', 'NotSupportedError');
      }
    }
  }

  let lastToken = 0;

  class LocationManager extends EventTarget {
    constructor() {
      super();
      nativeOnly(new.target);
    }

    static get GPS_PROVIDER() { return constant('GPS_PROVIDER'); }
    static get NETWORK_PROVIDER() { return constant('NETWORK_PROVIDER'); }
    static get PASSIVE_PROVIDER() { return constant('PASSIVE_PROVIDER'); }

    // The system's location switch. Asks the system on every read
    get isLocationEnabled() {
      return nativeGet(this, 'isLocationEnabled');
    }

    // The providers' names; { enabledOnly: true } keeps the ones that are on
    getProviders(options) {
      const o = optionsObject(options, failed('getProviders', 'LocationManager'));
      return Object.freeze(nativeCall(this, 'getProviders', [Boolean(o.enabledOnly)]));
    }

    isProviderEnabled(provider) {
      const what = failed('isProviderEnabled', 'LocationManager');
      requireArguments(arguments.length, 1, 'isProviderEnabled', 'LocationManager');
      return nativeCall(this, 'isProviderEnabled', [providerArgument(this, provider, what)]);
    }

    // The last position this provider knew, or null
    getLastKnownLocation(provider) {
      const what = failed('getLastKnownLocation', 'LocationManager');
      requireArguments(arguments.length, 1, 'getLastKnownLocation', 'LocationManager');
      const name = providerArgument(this, provider, what);
      const raw = settled(nativeCall(this, 'getLastKnownLocation', [name]));
      return raw === null ? null : locationOf(raw);
    }

    // One fresh position, or null when the provider gives none in time
    getCurrentLocation(provider, options) {
      const what = failed('getCurrentLocation', 'LocationManager');
      requireArguments(arguments.length, 1, 'getCurrentLocation', 'LocationManager');
      const name = providerArgument(this, provider, what);
      const o = optionsObject(options, what);
      const signal = o.signal;
      if (signal !== undefined && !(signal instanceof globalThis.AbortSignal)) {
        throw new TypeError(what + ': options.signal must be an AbortSignal, got ' + describeValue(signal));
      }
      notOnAndroid11(o, ['quality', 'duration'], what);
      const quality = o.quality === undefined ? null : enumArgument('locationQuality', o.quality, what + ': quality');
      const duration = integerOption(o.duration, what + ': duration', 1);
      if (signal !== undefined && signal.aborted) return Promise.reject(signal.reason);

      const token = ++lastToken;
      const answer = nativeCallAsync(this, 'getCurrentLocation', [name, quality, duration, token]);
      return new Promise((resolve, reject) => {
        let done = false;
        const finish = () => {
          done = true;
          if (signal !== undefined) removeEventListenerOn(signal, 'abort', onAbort);
        };
        const onAbort = () => {
          if (done) return;
          finish();
          nativeCall(this, 'cancelCurrentLocation', [token]);
          reject(signal.reason);
        };
        if (signal !== undefined) addEventListenerOn(signal, 'abort', onAbort, { once: true });
        answer.then((raw) => {
          if (done) return;
          finish();
          try {
            const result = settled(raw);
            resolve(result === null ? null : locationOf(result));
          } catch (err) {
            reject(err);
          }
        }, (err) => {
          if (done) return;
          finish();
          reject(err);
        });
      });
    }

    // Starts sending this provider's positions as locationchange; asking again changes the request
    requestLocationUpdates(provider, request) {
      const what = failed('requestLocationUpdates', 'LocationManager');
      requireArguments(arguments.length, 2, 'requestLocationUpdates', 'LocationManager');
      const name = providerArgument(this, provider, what);
      if (!isObject(request)) throw new TypeError(what + ': request must be an object, got ' + describeValue(request));
      if (request.interval === undefined) throw new TypeError(what + ': request.interval is required');
      notOnAndroid11(request, ['quality', 'minUpdateInterval', 'maxUpdates', 'duration', 'maxUpdateDelay'], what);
      // null is 0 (Web IDL); only a missing interval is an error
      const interval = integerOption(request.interval === null ? 0 : request.interval, what + ': interval', 0);
      let minUpdateDistance = 0;
      if (request.minUpdateDistance !== undefined) {
        minUpdateDistance = finite(request.minUpdateDistance, what + ': minUpdateDistance');
        if (minUpdateDistance < 0) {
          throw new RangeError(what + ': minUpdateDistance must be at least 0, got ' + minUpdateDistance);
        }
      }
      const quality = request.quality === undefined
        ? 'balancedPowerAccuracy'
        : enumArgument('locationQuality', request.quality, what + ': quality');
      const options = {
        interval,
        minUpdateDistance,
        quality,
        minUpdateInterval: integerOption(request.minUpdateInterval, what + ': minUpdateInterval', 0),
        maxUpdates: integerOption(request.maxUpdates, what + ': maxUpdates', 1),
        duration: integerOption(request.duration, what + ': duration', 1),
        maxUpdateDelay: integerOption(request.maxUpdateDelay, what + ': maxUpdateDelay', 0) ?? 0,
      };
      settled(nativeCall(this, 'requestLocationUpdates', [name, options]));
    }

    // Stops this provider's positions; does nothing when it is not being received
    removeUpdates(provider) {
      requireArguments(arguments.length, 1, 'removeUpdates', 'LocationManager');
      nativeCall(this, 'removeUpdates', [toText(provider)]);
    }

    [kSubscribe](type, on) {
      if (type === 'locationenabledchange' || type === 'providerschange') subscribeNative(this, type, on);
    }
  }
  if (sdk31) {
    Object.defineProperty(LocationManager, 'FUSED_PROVIDER', {
      get() { return constant('FUSED_PROVIDER'); },
      enumerable: false,
      configurable: true,
    });
    // Whether the system has this provider at all
    define(LocationManager.prototype, 'hasProvider', function hasProvider(provider) {
      requireArguments(arguments.length, 1, 'hasProvider', 'LocationManager');
      const name = toText(provider);
      if (name === '') throw new TypeError(failed('hasProvider', 'LocationManager') + ': the provider name is empty');
      return nativeCall(this, 'hasProvider', [name]);
    });
  }
  defineNativeClass('LocationManager', LocationManager);

  function forwardLocations(e) {
    const manager = e.target;
    const locations = e.locations.map(locationOf);
    dispatchEventOn(manager, new LocationChangeEvent('locationchange', { provider: e.provider, locations }));
  }

  // One per process, requested from native on first read
  let manager = null;
  Object.defineProperty(Application.prototype, 'locationManager', {
    get() {
      if (manager === null) {
        manager = nativeCallObject(application, 'locationManager', []);
        addEventListenerOn(manager, '@locationchange', forwardLocations);
      }
      return manager;
    },
    enumerable: true,
    configurable: true,
  });
})
