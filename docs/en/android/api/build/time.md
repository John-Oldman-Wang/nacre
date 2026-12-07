---
type: reference
native: "android.os.Build#TIME"
---

# `Build.TIME` static property

The **`Build.TIME`** static property is the moment this system was built.

## Value

An integer in milliseconds since January 1, 1970 (UTC), the same kind of time as `Date.now()`. `new Date(Build.TIME)` is that moment.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- Divided by 1000, it is the value of the phone's system property `ro.build.date.utc` (in seconds, visible on a computer with `adb shell getprop ro.build.date.utc`).

## Examples

```js
console.log(new Date(Build.TIME).toISOString());
```

**Result**: The console prints the moment this system was built, written like `2026-03-05T12:00:00.000Z`.

## Corresponding Android API

`Build.TIME`. Java has a `long`; here it is a number.

## See also

- [`Build.fingerprintedPartitions`](fingerprintedpartitions.md): when each partition was built
- [`Build`](../build.md)
