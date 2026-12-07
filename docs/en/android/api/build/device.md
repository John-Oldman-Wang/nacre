---
type: reference
native: "android.os.Build#DEVICE"
---

# `Build.DEVICE` static property

The **`Build.DEVICE`** static property is the name of the industrial design: the maker's internal code name for this hardware.

## Value

A string, such as `'oriole'`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It equals the value of the phone's system property `ro.product.device` (visible on a computer with `adb shell getprop ro.product.device`).

## Examples

```js
console.log(Build.DEVICE);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.DEVICE`.

## See also

- [`Build.MODEL`](model.md): the model shown to the user
- [`Build.PRODUCT`](product.md): the product name
- [`Build`](../build.md)
