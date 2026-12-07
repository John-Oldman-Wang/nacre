---
type: reference
native: "android.os.Build#SUPPORTED_ABIS"
---

# `Build.SUPPORTED_ABIS` static property

The **`Build.SUPPORTED_ABIS`** static property is all the ABIs this phone supports, the preferred one first. An ABI is the specification of which processor native code is built for and which calling conventions it follows, such as `'arm64-v8a'`.

## Value

A frozen array of strings, such as `['arm64-v8a']`.

- Readable: yes. Each read returns the same array.
- Writable: no. Assigning to it throws `TypeError`. The array is frozen; nothing can be added, removed or changed.
- It belongs to the system installed on the phone; it doesn't change while the app runs, and there is no change notification.
- Joined with commas, it equals the value of the phone's system property `ro.product.cpu.abilist` (visible on a computer with `adb shell getprop ro.product.cpu.abilist`).

## Examples

```js
console.log(Build.SUPPORTED_ABIS.join(', '));
```

**Result**: The console prints the ABIs in the array, separated by commas.

## Corresponding Android API

`Build.SUPPORTED_ABIS`. Java gives a `String[]`; here it is a frozen array.

## See also

- [`Build.SUPPORTED_64_BIT_ABIS`](supported_64_bit_abis.md): the 64-bit ones among them
- [`Build.SUPPORTED_32_BIT_ABIS`](supported_32_bit_abis.md): the 32-bit ones among them
- [`Build`](../build.md)
