---
type: reference
native: "android.os.Build#BOARD"
---

# `Build.BOARD` static property

The **`Build.BOARD`** static property is the name of the phone's underlying board.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It equals the value of the phone's system property `ro.product.board` (visible on a computer with `adb shell getprop ro.product.board`).

## Examples

```js
console.log(Build.BOARD);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.BOARD`.

## See also

- [`Build.HARDWARE`](hardware.md): the name of the hardware
- [`Build`](../build.md)
