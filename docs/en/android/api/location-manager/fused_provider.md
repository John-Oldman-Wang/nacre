---
type: reference
native: "android.location.LocationManager#FUSED_PROVIDER"
---

# `LocationManager.FUSED_PROVIDER` static property

The **`LocationManager.FUSED_PROVIDER`** static property is the name of the fused location provider: `'fused'`. With this provider the system combines satellites, cell towers, Wi-Fi and the phone's sensors to give a position.

> **Note**: This property exists from Android 12. On Android 11, `LocationManager` doesn't have it: `'FUSED_PROVIDER' in LocationManager` is `false`, and reading it gives `undefined`.

## Value

The string `'fused'`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change, and there is no change notification.
- On a Pixel 6 (Android 17) it reads `'fused'`.
- Having the name doesn't mean the phone has the provider. Check with [`hasProvider()`](hasprovider.md) before using it.

## Examples

```js
const manager = application.locationManager;
const fused = LocationManager.FUSED_PROVIDER;
const provider = fused !== undefined && manager.getProviders().includes(fused) ? fused : LocationManager.GPS_PROVIDER;
console.log('Using', provider);
```

**Result**: When the phone has the fused provider it prints `Using fused`; when it doesn't (including on Android 11) it prints `Using gps`.

## Corresponding Android API

`LocationManager.FUSED_PROVIDER`, added in Android 12 (API 31).

## See also

- [`LocationManager`](../location-manager.md#providers): the location providers
- [`hasProvider()`](hasprovider.md)
