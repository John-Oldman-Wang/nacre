---
type: reference
native: "android.location.Location#getLatitude"
---

# `ALocation`: `latitude` property

The read-only **`latitude`** property is the position's latitude, in degrees.

## Value

A number, in degrees. The equator is 0, north is positive, south is negative, the North Pole is 90 and the South Pole is -90.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions from the system: in the WGS84 coordinate system, the one GPS uses.
- For positions created with [`new ALocation()`](constructor.md): `init.latitude`, 0 when not given. The range is not checked on creation.

## Examples

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737 });
console.log(place.latitude >= 0 ? place.latitude + ' N' : -place.latitude + ' S');
```

**Result**: The console prints `31.2304 N`.

## Corresponding Android API

`Location.getLatitude()`.

## See also

- [`longitude`](longitude.md)
- [`accuracy`](accuracy.md): how accurate this latitude and longitude are
