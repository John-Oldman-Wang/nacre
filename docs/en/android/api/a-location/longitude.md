---
type: reference
native: "android.location.Location#getLongitude"
---

# `ALocation`: `longitude` property

The read-only **`longitude`** property is the position's longitude, in degrees.

## Value

A number, in degrees. The prime meridian through Greenwich in England is 0, east is positive, west is negative, and the range is -180 to 180.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions from the system: in the WGS84 coordinate system, the one GPS uses.
- For positions created with [`new ALocation()`](constructor.md): `init.longitude`, 0 when not given. The range is not checked on creation.

## Examples

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737 });
console.log(place.longitude >= 0 ? place.longitude + ' E' : -place.longitude + ' W');
```

**Result**: The console prints `121.4737 E`.

## Corresponding Android API

`Location.getLongitude()`.

## See also

- [`latitude`](latitude.md)
- [`accuracy`](accuracy.md): how accurate this latitude and longitude are
