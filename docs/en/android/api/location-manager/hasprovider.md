---
type: reference
native: "android.location.LocationManager#hasProvider"
---

# `LocationManager`: `hasProvider()` method

The **`hasProvider()`** method returns whether this phone has a given location provider, whether or not it is on right now.

> **Note**: This method exists from Android 12. Android 11 doesn't have it: `'hasProvider' in manager` is `false`. On Android 11, check with [`getProviders()`](getproviders.md).

## Syntax

```
hasProvider(provider)
```

### Parameters

**`provider`**

The name of a location provider, such as `'gps'`. Converted to a string with `String()`; `null` and `undefined` count as the empty string.

### Return value

A boolean: `true` when the phone has this provider, `false` when it doesn't.

- On a Pixel 6 (Android 17), `hasProvider('passive')` is `true` and a made-up name is `false`.
- It needs no permission; it can be called without a location permission.

### Exceptions

**`TypeError`**

No argument at all: `Failed to execute 'hasProvider' on 'LocationManager': 1 argument required, but only 0 present.`

The name is the empty string (`null` and `undefined` count too): `Failed to execute 'hasProvider' on 'LocationManager': the provider name is empty`

A name that isn't empty but that this phone doesn't have doesn't throw; it returns `false`.

## Examples

```js
const manager = application.locationManager;
const fused = LocationManager.FUSED_PROVIDER;
if (manager.hasProvider !== undefined && fused !== undefined) {
  console.log(manager.hasProvider(fused) ? 'Has the fused provider' : 'No fused provider');
}
```

**Result**: From Android 12, the console prints one of the two sentences depending on whether this phone has `'fused'`; on Android 11 it prints nothing.

## Corresponding Android API

`LocationManager.hasProvider(String provider)`, added in Android 12 (API 31).

## See also

- [`getProviders()`](getproviders.md): all the providers
- [`isProviderEnabled()`](isproviderenabled.md): whether a given provider is on
