---
type: reference
native: "android.location.LocationManager#removeUpdates"
---

# `LocationManager`: `removeUpdates()` method

The **`removeUpdates()`** method has a location provider stop sending positions: it stops the continuous fixing that [`requestLocationUpdates()`](requestlocationupdates.md) started.

## Syntax

```
removeUpdates(provider)
```

### Parameters

**`provider`**

The name of a location provider, such as `'gps'`. Converted to a string with `String()`; `null` and `undefined` count as the empty string.

### Return value

None (`undefined`).

- After the call, this provider dispatches no more [`locationchange`](locationchange-event.md). Other providers carry on.
- When this provider isn't sending positions, it does nothing and doesn't throw. The same goes for a name this phone doesn't have.
- It needs no permission.
- Verified on a Pixel 6 (Android 17): after `removeUpdates('gps')`, no `locationchange` arrived within 2.5 seconds after the test position changed again; calling it for `'network'`, which wasn't sending, didn't throw.

### Exceptions

**`TypeError`**

No argument at all: `Failed to execute 'removeUpdates' on 'LocationManager': 1 argument required, but only 0 present.`

## Examples

```js
const manager = application.locationManager;
manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 1000 });
setTimeout(() => {
  manager.removeUpdates(LocationManager.GPS_PROVIDER);
  console.log('No longer receiving positions');
}, 30000);
```

**Effect**: Once the app has the precise location permission, it receives positions for 30 seconds, then stops, and the console prints `No longer receiving positions`.

## Corresponding Android API

`LocationManager.removeUpdates(LocationListener listener)`. Java stops by listener; here it stops by provider name.

## See also

- [`requestLocationUpdates()`](requestlocationupdates.md)
- [`locationchange`](locationchange-event.md)
