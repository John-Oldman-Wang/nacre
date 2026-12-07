---
type: reference
native: "android.os.Build#BOOTLOADER"
---

# `Build.BOOTLOADER` static property

The **`Build.BOOTLOADER`** static property is the version of the bootloader. The bootloader is the program that runs first when the phone powers on, and it starts the system.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It equals the value of the phone's system property `ro.bootloader` (visible on a computer with `adb shell getprop ro.bootloader`).

## Examples

```js
console.log(Build.BOOTLOADER);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.BOOTLOADER`.

## See also

- [`Build.radioVersion`](radioversion.md): the version of the radio firmware
- [`Build`](../build.md)
