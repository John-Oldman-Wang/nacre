---
type: reference
native: "android.content.Context#getSystemService"
---

# `Application`: `locationManager` property

The read-only **`locationManager`** property is the app's [`LocationManager`](../location-manager.md): getting positions, receiving positions continuously, and the system's location setting.

## Value

A `LocationManager`.

- Readable: yes. Every read returns the same object; `application.locationManager === application.locationManager` is `true`.
- Writable: no.
- It can be read at the top level of `main.js`, with no need to wait for an activity. Reading it needs no location permission; only getting positions does.

## Examples

```js
const manager = application.locationManager;
console.log(manager instanceof LocationManager, manager === application.locationManager);
```

**Result**: The console prints `true true`.

## Corresponding Android API

`Context.getSystemService(LocationManager.class)`.

## See also

- [`LocationManager`](../location-manager.md)
- [Getting the location](../../guides/location.md)
