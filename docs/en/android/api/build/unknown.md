---
type: reference
native: "android.os.Build#UNKNOWN"
---

# `Build.UNKNOWN` static property

The **`Build.UNKNOWN`** static property is the string `'unknown'`, used when the value of another field is not known.

## Value

A string, always `'unknown'`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- To tell whether a field is unknown, compare it with this: `Build.BOOTLOADER === Build.UNKNOWN`.

## Examples

```js
console.log(Build.UNKNOWN);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.UNKNOWN`.

## See also

- [`Build.BOOTLOADER`](bootloader.md): the bootloader version
- [`Build`](../build.md)
