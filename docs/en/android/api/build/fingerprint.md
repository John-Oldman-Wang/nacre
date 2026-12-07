---
type: reference
native: "android.os.Build#FINGERPRINT"
---

# `Build.FINGERPRINT` static property

The **`Build.FINGERPRINT`** static property is a string that uniquely identifies this system build.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It is put together from other fields in a fixed format: `${Build.BRAND}/${Build.PRODUCT}/${Build.DEVICE}:${Build.VERSION.RELEASE_OR_CODENAME}/${Build.ID}/${Build.VERSION.INCREMENTAL}:${Build.TYPE}/${Build.TAGS}`.
- To use one part of it, read that field directly instead of splitting this string.
- It equals the value of the phone's system property `ro.build.fingerprint` (visible on a computer with `adb shell getprop ro.build.fingerprint`).

## Examples

```js
console.log(Build.FINGERPRINT);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.FINGERPRINT`.

## See also

- [`Build.fingerprintedPartitions`](fingerprintedpartitions.md): each partition's own fingerprint
- [`Build`](../build.md)
