---
type: reference
native: "android.os.Build#TAGS"
---

# `Build.TAGS` static property

The **`Build.TAGS`** static property is the tags that describe this system build, separated by commas.

## Value

A string, such as `'release-keys'`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It equals the value of the phone's system property `ro.build.tags` (visible on a computer with `adb shell getprop ro.build.tags`).

## Examples

```js
console.log(Build.TAGS);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.TAGS`.

## See also

- [`Build.TYPE`](type.md): the build type
- [`Build`](../build.md)
