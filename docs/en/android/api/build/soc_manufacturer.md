---
type: reference
native: "android.os.Build#SOC_MANUFACTURER"
---

# `Build.SOC_MANUFACTURER` static property

The **`Build.SOC_MANUFACTURER`** static property is the manufacturer of the main chip (SoC). The SoC is the main chip that puts the processor, the graphics processor and more together.

## Value

A string.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- Available from Android 12. On older systems `Build` doesn't have this property: `'SOC_MANUFACTURER' in Build` is `false`, and reading it gives `undefined`.
- It equals the value of the phone's system property `ro.soc.manufacturer` (visible on a computer with `adb shell getprop ro.soc.manufacturer`).

## Examples

```js
console.log(Build.SOC_MANUFACTURER ?? 'This system is too old to have this field');
```

**Result**: From Android 12, the console prints its value; on older systems it prints `This system is too old to have this field`.

## Corresponding Android API

`Build.SOC_MANUFACTURER`.

## See also

- [`Build.SOC_MODEL`](soc_model.md): the model of the main chip
- [`Build`](../build.md)
