---
type: reference
native: "android.os.Build#SUPPORTED_64_BIT_ABIS"
---

# `Build.SUPPORTED_64_BIT_ABIS` static property

The **`Build.SUPPORTED_64_BIT_ABIS`** static property is the 64-bit ABIs this phone supports, the preferred one first.

## Value

A frozen array of strings, such as `['arm64-v8a']`.

- Readable: yes. Each read returns the same array.
- Writable: no. Assigning to it throws `TypeError`. The array is frozen; nothing can be added, removed or changed.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- Joined with commas, it equals the value of the phone's system property `ro.product.cpu.abilist64` (visible on a computer with `adb shell getprop ro.product.cpu.abilist64`).

## Examples

```js
console.log(Build.SUPPORTED_64_BIT_ABIS.join(', '));
```

**Result**: The console prints the ABIs in the array, separated by commas.

## Corresponding Android API

`Build.SUPPORTED_64_BIT_ABIS`. Java gives a `String[]`; here it is a frozen array.

## See also

- [`Build.SUPPORTED_ABIS`](supported_abis.md): all of them
- [`Build`](../build.md)
