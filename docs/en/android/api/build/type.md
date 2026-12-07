---
type: reference
native: "android.os.Build#TYPE"
---

# `Build.TYPE` static property

The **`Build.TYPE`** static property is the type of this system build: `'user'` is the release for users, `'userdebug'` is a build with debugging features, `'eng'` is a build for development.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It equals the value of the phone's system property `ro.build.type` (visible on a computer with `adb shell getprop ro.build.type`).

## Examples

```js
console.log(Build.TYPE);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.TYPE`.

## See also

- [`Build.TAGS`](tags.md): the build tags
- [`Build`](../build.md)
