---
type: reference
native: "android.os.Build#BRAND"
---

# `Build.BRAND` static property

The **`Build.BRAND`** static property is the brand the product is sold under.

## Value

A string, such as `'google'`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- It equals the value of the phone's system property `ro.product.brand` (visible on a computer with `adb shell getprop ro.product.brand`).

## Examples

```js
console.log(Build.BRAND);
```

**Result**: The console prints its value.

## Corresponding Android API

`Build.BRAND`.

## See also

- [`Build.MANUFACTURER`](manufacturer.md): the manufacturer
- [`Build.MODEL`](model.md): the model
- [`Build`](../build.md)
