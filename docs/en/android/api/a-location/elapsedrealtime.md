---
type: reference
native: "android.location.Location#getElapsedRealtimeNanos"
---

# `ALocation`: `elapsedRealtime` property

The read-only **`elapsedRealtime`** property is the moment of the fix, in milliseconds, on the same clock as [`performance.now()`](../performance/now.md). Subtract it from `performance.now()` to get how many milliseconds ago this position was fixed.

## Value

A number, in milliseconds; or `null`: there is no such moment.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions from the system: usually present. Verified on a Pixel 6 (Android 17): for a position just given by `getCurrentLocation()`, `elapsedRealtime` was within 60 seconds of `performance.now()`.
- For positions created with [`new ALocation()`](constructor.md): `init.elapsedRealtime`, stored as given; `null` when not given.
- `performance.now()` counts from the start of the app's process, so for a position fixed before the process started (such as an old position from [`getLastKnownLocation()`](../location-manager/getlastknownlocation.md)), this number is negative. Subtracting still works.
- Unlike [`time`](time.md), the user or the network changing the phone's time doesn't affect it. Use it to work out how old a position is.

## Examples

### Using only positions from the last 2 minutes

```js
const manager = application.locationManager;
const last = manager.getLastKnownLocation(LocationManager.GPS_PROVIDER);
const fresh = last !== null && last.elapsedRealtime !== null && performance.now() - last.elapsedRealtime < 120000;
console.log(fresh ? 'The last position is recent; use it' : 'Need a new fix');
```

**Effect**: Once the app has the precise location permission, it prints `The last position is recent; use it` when the last position was fixed within the last 2 minutes, and `Need a new fix` when there is no position or it is older.

## Corresponding Android API

`Location.getElapsedRealtimeNanos()`. Java gives nanoseconds since boot; here it is converted to milliseconds on the `performance.now()` clock and can be subtracted from `performance.now()` directly. Java's 0 (not set) is written as `null`.

## See also

- [`elapsedRealtimeUncertainty`](elapsedrealtimeuncertainty.md): the uncertainty of this moment
- [`time`](time.md): the moment of the fix as a date and time
- [`performance.now()`](../performance/now.md)
