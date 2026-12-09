---
type: reference
native: "android.location.Location#getProvider"
---

# `ALocation`: `provider` property

The read-only **`provider`** property is the name of the location provider that gave this position, such as `'gps'`.

## Value

A string, or `null`: which provider is unknown.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions from the system: the provider that fixed this position. Verified on a Pixel 6 (Android 17): for the position given by `getCurrentLocation('gps')`, `provider` is `'gps'`.
- For positions created with [`new ALocation()`](constructor.md): `init.provider`; `null` when not given.

For the names of the providers, see [`LocationManager`](../location-manager.md#providers).

## Examples

```js
const place = new ALocation({ provider: LocationManager.GPS_PROVIDER, latitude: 31.2304, longitude: 121.4737 });
console.log(place.provider, new ALocation().provider);
```

**Result**: The console prints `gps null`.

## Corresponding Android API

`Location.getProvider()`.

## See also

- [`LocationManager`](../location-manager.md#providers): the location providers
- [`isMock`](ismock.md): whether it is a mock position
