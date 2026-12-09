---
type: reference
native: "android.location.Location#distanceTo"
---

# `ALocation`: `distanceTo()` method

The **`distanceTo()`** method returns the distance from this position to another point, in meters.

## Syntax

```
distanceTo(dest)
```

### Parameters

**`dest`**

The other point: any object with `latitude` and `longitude` (degrees), such as another `ALocation` or `{ latitude: 39.9042, longitude: 116.4074 }`. Both members are converted with `Number()`.

### Return value

A number, in meters: the distance between the two points along the shortest route on the WGS84 ellipsoid.

- Only latitude and longitude count; height is ignored.
- Like Android, the result has single-precision floating-point precision, about 7 significant digits.
- The distance to the same point is 0.
- It is computed in JS only; it needs no permission and no activity.
- Verified on a Pixel 6 (Android 17): the distance from Shanghai (31.2304, 121.4737) to Beijing (39.9042, 116.4074) is between 1060 km and 1075 km.

### Exceptions

**`TypeError`**

- No argument at all: `Failed to execute 'distanceTo' on 'ALocation': 1 argument required, but only 0 present.`
- `dest` is not an object: `Failed to execute 'distanceTo' on 'ALocation': expected an object with latitude and longitude, got null` (what follows `got` is the value passed in)
- `latitude` or `longitude` doesn't convert to a finite number: for example `Failed to execute 'distanceTo' on 'ALocation': latitude must be a finite number, got undefined`

## Examples

### How far the store is

```js
const store = { latitude: 39.9042, longitude: 116.4074 };
const here = new ALocation({ latitude: 31.2304, longitude: 121.4737 });
const meters = here.distanceTo(store);
console.log(meters < 1000 ? Math.round(meters) + ' m' : (meters / 1000).toFixed(1) + ' km');
```

**Result**: The console prints `1065.8 km`.

## Corresponding Android API

`Location.distanceTo(Location dest)`. In Java `dest` must be a `Location`; here any object with `latitude` and `longitude` works. The algorithm is the same as Java's, and so are the results.

## See also

- [`bearingTo()`](bearingto.md): the direction toward that point
- [`ALocation.distanceBetween()`](distancebetween.md): works without creating an `ALocation`
