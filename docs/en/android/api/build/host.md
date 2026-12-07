---
type: reference
native: "android.os.Build#HOST"
---

# `Build.HOST` static property

The **`Build.HOST`** static property is the name of the machine that built this system.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It equals the value of the phone's system property `ro.build.host` (visible on a computer with `adb shell getprop ro.build.host`).

## Examples

```js
console.log(Build.HOST);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.HOST`.

## See also

- [`Build.USER`](user.md): the user that built the system
- [`Build.TIME`](time.md): when it was built
- [`Build`](../build.md)
