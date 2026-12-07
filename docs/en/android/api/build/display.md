---
type: reference
native: "android.os.Build#DISPLAY"
---

# `Build.DISPLAY` static property

The **`Build.DISPLAY`** static property is a build ID meant to be shown to the user.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It equals the value of the phone's system property `ro.build.display.id` (visible on a computer with `adb shell getprop ro.build.display.id`).

## Examples

```js
console.log(Build.DISPLAY);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.DISPLAY`.

## See also

- [`Build.ID`](id.md): the build ID
- [`Build`](../build.md)
