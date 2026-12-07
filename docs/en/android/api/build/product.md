---
type: reference
native: "android.os.Build#PRODUCT"
---

# `Build.PRODUCT` static property

The **`Build.PRODUCT`** static property is the name of the overall product.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It equals the value of the phone's system property `ro.product.name` (visible on a computer with `adb shell getprop ro.product.name`).

## Examples

```js
console.log(Build.PRODUCT);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.PRODUCT`.

## See also

- [`Build.DEVICE`](device.md): the design code name
- [`Build`](../build.md)
