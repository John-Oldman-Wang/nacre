---
type: reference
native: "android.location.Location#getTime"
---

# `ALocation`: `time` property

The read-only **`time`** property is the moment of the fix: milliseconds since January 1, 1970 (UTC), on the same clock as `Date.now()`.

## Value

A number, in milliseconds.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions from the system: the moment this position was fixed. Verified on a Pixel 6 (Android 17): for a position just given by `getCurrentLocation()`, `time` was within 60 seconds of `Date.now()`.
- For positions created with [`new ALocation()`](constructor.md): `init.time`, 0 when not given.
- This is the phone's date and time; when the user or the network changes the phone's time, it jumps with it. To work out how long ago a position was fixed, use [`elapsedRealtime`](elapsedrealtime.md), which changing the time doesn't affect.

## Examples

```js
application.locationManager.getCurrentLocation(LocationManager.GPS_PROVIDER).then((location) => {
  if (location === null) return;
  console.log('Fixed at', new Date(location.time).toISOString());
});
```

**Effect**: Once the app has the precise location permission, the console prints the moment of the fix, such as `Fixed at 2026-12-08T09:30:12.000Z` (UTC).

## Corresponding Android API

`Location.getTime()`.

## See also

- [`elapsedRealtime`](elapsedrealtime.md): use it to work out how old a position is
