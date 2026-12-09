---
type: reference
native: "android.location.Location#Location(java.lang.String)"
---

# `ALocation()` constructor

The **`ALocation()`** constructor creates an [`ALocation`](../a-location.md) from a latitude, a longitude and other quantities.

## Syntax

```
new ALocation()
new ALocation({ latitude, longitude })
new ALocation({ provider, latitude, longitude, time, elapsedRealtime, altitude, accuracy, verticalAccuracy, bearing, bearingAccuracy, speed, speedAccuracy, elapsedRealtimeUncertainty, mslAltitude, mslAltitudeAccuracy, isMock })
```

### Parameters

**`init`**

Optional. An object whose members can all be left out. When it is left out, or given as `null` or `undefined`, the position is at latitude 0, longitude 0, and every other member has its default.

**`init.provider`**

The name of the location provider. Converted to a string with `String()`. When not given, or given as `null` or `undefined`, it is `null`.

**`init.latitude`**, **`init.longitude`**

The latitude and longitude, in degrees. Converted with `Number()`; default 0. The range is not checked.

**`init.time`**

The moment of the fix, in milliseconds since January 1, 1970 (UTC). Converted with `Number()`; default 0.

**`init.elapsedRealtime`**

The moment of the fix, in milliseconds, on the same clock as [`performance.now()`](../performance/now.md). Stored as given, without conversion.

**`init.altitude`**, **`init.accuracy`**, **`init.verticalAccuracy`**, **`init.bearing`**, **`init.bearingAccuracy`**, **`init.speed`**, **`init.speedAccuracy`**, **`init.elapsedRealtimeUncertainty`**, **`init.mslAltitude`**, **`init.mslAltitudeAccuracy`**

The properties of the same name; see each property's page for its unit. Converted with `Number()`. When not given, or given as `null` or `undefined`, that property is `null`. The range is not checked.

`mslAltitude` and `mslAltitudeAccuracy` exist from Android 14; on older systems they have no effect when given, and the position doesn't have these two properties.

**`init.isMock`**

Whether it is a mock position. Converted with `Boolean()`; default `false`.

### Return value

A new `ALocation`, frozen.

### Exceptions

**`TypeError`**

- `init` is not an object, such as a string: `Failed to construct 'ALocation': init must be an object, got "abc"`
- A number member doesn't convert to a finite number: for example `Failed to construct 'ALocation': init.latitude must be a finite number, got NaN`

## Examples

### Only a latitude and longitude

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737 });
console.log(place.latitude, place.longitude, place.provider, place.accuracy, place.time, place.isMock);
```

**Result**: The console prints `31.2304 121.4737 null null 0 false`.

### Testing code that handles positions

```js
/** @param {ALocation} location */
function describe(location) {
  return location.accuracy !== null && location.accuracy <= 20 ? 'accurate' : 'not accurate';
}

console.log(describe(new ALocation({ latitude: 31.2, longitude: 121.5, accuracy: 8 })));
console.log(describe(new ALocation({ latitude: 31.2, longitude: 121.5, accuracy: 300 })));
console.log(describe(new ALocation({ latitude: 31.2, longitude: 121.5 })));
```

**Result**: The console prints `accurate`, `not accurate`, `not accurate`.

### Invalid values

```js
try {
  new ALocation({ latitude: Number('north') });
} catch (err) {
  console.log(err instanceof TypeError);
}
```

**Result**: The console prints `true`.

## Corresponding Android API

`new Location(String provider)`, then the setters such as `setLatitude()` and `setAccuracy()` for each quantity. Here everything is given at once in `init`, and it can't be changed after creation. Java's `setElapsedRealtimeNanos()` takes nanoseconds since boot; `elapsedRealtime` here is milliseconds on the `performance.now()` clock.

## See also

- [`ALocation`](../a-location.md)
- [`distanceTo()`](distanceto.md): the distance between two points
