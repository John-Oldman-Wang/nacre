---
type: reference
native: "android.os.Build#ODM_SKU"
---

# `Build.ODM_SKU` static property

The **`Build.ODM_SKU`** static property is the SKU of this device as set by the original design manufacturer (ODM). An ODM is a company that designs and makes devices for a brand; an SKU is a code that tells apart configurations of the same model.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- Available from Android 12. On older systems `Build` doesn't have this property: `'ODM_SKU' in Build` is `false`, and reading it gives `undefined`.

## Examples

```js
console.log(Build.ODM_SKU ?? 'This system is too old to have this field');
```

**Result**: From Android 12, the console prints its value; on older systems it prints `This system is too old to have this field`.

## Corresponding Android API

`Build.ODM_SKU`.

## See also

- [`Build.SKU`](sku.md): the SKU of the hardware
- [`Build`](../build.md)
