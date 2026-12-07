---
type: reference
native: "android.os.Build#ID"
---

# `Build.ID` static property

The **`Build.ID`** static property is the ID or label of this system build.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It equals the value of the phone's system property `ro.build.id` (visible on a computer with `adb shell getprop ro.build.id`).

## Examples

```js
console.log(Build.ID);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.ID`.

## See also

- [`Build.DISPLAY`](display.md): the build ID shown to the user
- [`Build.FINGERPRINT`](fingerprint.md): the build fingerprint
- [`Build`](../build.md)
