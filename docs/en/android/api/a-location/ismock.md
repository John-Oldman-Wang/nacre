---
type: reference
native: "android.location.Location#isMock"
---

# `ALocation`: `isMock` property

The read-only **`isMock`** property says whether this position is a mock one: it came from a test location provider or from a mock location app on the phone, not from real positioning.

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- `true`: a mock position. Verified on a Pixel 6 (Android 17): for positions sent from a test location provider, `isMock` is `true`.
- `false`: real positioning.
- For positions created with [`new ALocation()`](constructor.md): `init.isMock` converted with `Boolean()`, `false` when not given.

## Examples

```js
application.locationManager.getCurrentLocation(LocationManager.GPS_PROVIDER).then((location) => {
  if (location === null) return;
  if (location.isMock) {
    console.log('This is a mock position; it can\'t be used to check in');
    return;
  }
  console.log('Checked in');
});
```

**Effect**: Once the app has the precise location permission, it prints `This is a mock position; it can't be used to check in` when the position is a mock one, and `Checked in` otherwise.

## Corresponding Android API

`Location.isMock()`; on Android 11, `Location.isFromMockProvider()`.

## See also

- [`provider`](provider.md): which location provider gave it
