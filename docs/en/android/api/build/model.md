---
type: reference
native: "android.os.Build#MODEL"
---

# `Build.MODEL` static property

The **`Build.MODEL`** static property is the model name of the product as shown to the user.

## Value

A string, such as `'Pixel 6'`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It equals the value of the phone's system property `ro.product.model` (visible on a computer with `adb shell getprop ro.product.model`).

## Examples

```js
console.log(Build.MODEL);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.MODEL`.

## See also

- [`Build.MANUFACTURER`](manufacturer.md): the manufacturer
- [`Build.DEVICE`](device.md): the design code name
- [`Build`](../build.md)
