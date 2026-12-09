---
type: reference
native: "android.location.Location#distanceBetween"
---

# `ALocation.distanceBetween()` static method

The **`ALocation.distanceBetween()`** static method works out the distance between two points, and the directions when setting out and on arrival. No `ALocation` needs to be created first.

## Syntax

```
ALocation.distanceBetween(start, end)
```

### Parameters

**`start`**, **`end`**

The start and end points: any objects with `latitude` and `longitude` (degrees), such as `ALocation`s or `{ latitude: 31.2304, longitude: 121.4737 }`. The members are converted with `Number()`.

### Return value

A new plain object, one per call:

| Member | Meaning |
| --- | --- |
| `distance` | The distance between the two points, in meters. The same as [`distanceTo(end)`](distanceto.md) on `start` |
| `initialBearing` | The direction when setting out from the start, in degrees, -180 to 180. The same as [`bearingTo(end)`](bearingto.md) on `start` |
| `finalBearing` | The direction on arriving at the end, in degrees, -180 to 180 |

- Both directions are measured clockwise from north. Following the shortest route on the WGS84 ellipsoid, the direction keeps changing, so the two directions are usually different.
- Like Android, the results have single-precision floating-point precision.
- It is computed in JS only; it needs no permission and no activity.
- Verified on a Pixel 6 (Android 17): from Shanghai to Beijing, `distance` equals `distanceTo()`, `initialBearing` equals `bearingTo()`, and `finalBearing` is a number.

### Exceptions

**`TypeError`**

- Fewer than two arguments: `Failed to execute 'distanceBetween' on 'ALocation': 2 arguments required, but only 1 present.`
- `start` or `end` is not an object: `Failed to execute 'distanceBetween' on 'ALocation': expected an object with latitude and longitude, got null` (what follows `got` is the value passed in)
- `latitude` or `longitude` doesn't convert to a finite number: for example `Failed to execute 'distanceBetween' on 'ALocation': longitude must be a finite number, got undefined`

## Examples

```js
const shanghai = { latitude: 31.2304, longitude: 121.4737 };
const beijing = { latitude: 39.9042, longitude: 116.4074 };
const { distance, initialBearing, finalBearing } = ALocation.distanceBetween(shanghai, beijing);
console.log(Math.round(distance / 1000), initialBearing.toFixed(1), finalBearing.toFixed(1));
```

**Result**: The console prints `1066 -24.1 -27.0`.

## Corresponding Android API

`Location.distanceBetween(double startLatitude, double startLongitude, double endLatitude, double endLongitude, float[] results)`. Java fills the `float[]` passed in (`results[0]` is the distance, `results[1]` and `results[2]` the two directions); here an object is returned. The algorithm is the same as Java's, and so are the results.

## See also

- [`distanceTo()`](distanceto.md), [`bearingTo()`](bearingto.md): working it out on an `ALocation`
