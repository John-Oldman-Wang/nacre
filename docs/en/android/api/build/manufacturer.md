---
type: reference
native: "android.os.Build#MANUFACTURER"
---

# `Build.MANUFACTURER` static property

The **`Build.MANUFACTURER`** static property is the manufacturer of the product and hardware.

## Value

A string, such as `'Google'`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It equals the value of the phone's system property `ro.product.manufacturer` (visible on a computer with `adb shell getprop ro.product.manufacturer`).

## Examples

```js
console.log(Build.MANUFACTURER);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.MANUFACTURER`.

## See also

- [`Build.BRAND`](brand.md): the brand
- [`Build.MODEL`](model.md): the model
- [`Build`](../build.md)
