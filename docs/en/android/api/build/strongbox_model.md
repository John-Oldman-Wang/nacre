---
type: reference
native: "android.os.Build#STRONGBOX_MODEL"
---

# `Build.STRONGBOX_MODEL` static property

The **`Build.STRONGBOX_MODEL`** static property is the model of the StrongBox. The StrongBox is a separate piece of secure hardware in the phone that stores and uses keys.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- Available from Android 17. On older systems `Build` doesn't have this property: `'STRONGBOX_MODEL' in Build` is `false`, and reading it gives `undefined`.

## Examples

```js
console.log(Build.STRONGBOX_MODEL ?? 'This system is too old to have this field');
```

**Result**: From Android 17, the console prints its value; on older systems it prints `This system is too old to have this field`.

## Corresponding Android API

`Build.STRONGBOX_MODEL`.

## See also

- [`Build.STRONGBOX_MANUFACTURER`](strongbox_manufacturer.md): the manufacturer of the StrongBox
- [`Build`](../build.md)
