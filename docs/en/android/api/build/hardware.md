---
type: reference
native: "android.os.Build#HARDWARE"
---

# `Build.HARDWARE` static property

The **`Build.HARDWARE`** static property is the name of the hardware.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It equals the value of the phone's system property `ro.hardware` (visible on a computer with `adb shell getprop ro.hardware`).

## Examples

```js
console.log(Build.HARDWARE);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.HARDWARE`.

## See also

- [`Build.BOARD`](board.md): the name of the board
- [`Build.SOC_MODEL`](soc_model.md): the model of the main chip
- [`Build`](../build.md)
