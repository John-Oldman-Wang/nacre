---
type: reference
native: "android.os.Build#SKU"
---

# `Build.SKU` static property

The **`Build.SKU`** static property is the SKU of the hardware: a code that tells apart configurations of the same model.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- Available from Android 12. On older systems `Build` doesn't have this property: `'SKU' in Build` is `false`, and reading it gives `undefined`.

## Examples

```js
console.log(Build.SKU ?? 'This system is too old to have this field');
```

**Result**: From Android 12, the console prints its value; on older systems it prints `This system is too old to have this field`.

## Corresponding Android API

`Build.SKU`.

## See also

- [`Build.ODM_SKU`](odm_sku.md): the SKU set by the ODM
- [`Build`](../build.md)
