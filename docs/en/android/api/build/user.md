---
type: reference
native: "android.os.Build#USER"
---

# `Build.USER` static property

The **`Build.USER`** static property is the user name that built this system.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It equals the value of the phone's system property `ro.build.user` (visible on a computer with `adb shell getprop ro.build.user`).

## Examples

```js
console.log(Build.USER);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.USER`.

## See also

- [`Build.HOST`](host.md): the machine that built the system
- [`Build`](../build.md)
