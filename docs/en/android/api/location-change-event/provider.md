---
type: reference
native: "android.location.LocationManager#requestLocationUpdates"
---

# `LocationChangeEvent`: `provider` property

The **`provider`** property is the name of the location provider that sent these positions: the one given when calling [`requestLocationUpdates()`](../location-manager/requestlocationupdates.md), such as `'gps'`.

## Value

A string.

- Read-only. Assigning to it throws `TypeError`.
- When several providers are received at the same time, use it to tell which provider the positions came from.
- Verified on a Pixel 6 (Android 17): while receiving `'gps'`, it is `'gps'`.
- Required when creating one with [`new`](constructor.md).

## Examples

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  if (e.provider === LocationManager.GPS_PROVIDER) console.log('A satellite position');
  else console.log('From', e.provider);
});
```

**Effect**: While receiving both `'gps'` and `'network'`, it prints `A satellite position` when a `'gps'` position arrives and `From network` for `'network'`.

## Corresponding Android API

Java's `onLocationChanged()` carries no provider name; providers are told apart by using one listener each. Here the event carries the provider name given in the request.

## See also

- [`locations`](locations.md)
- [`LocationChangeEvent`](../location-change-event.md)
