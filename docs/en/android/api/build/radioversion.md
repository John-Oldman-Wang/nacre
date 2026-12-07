---
type: reference
native: "android.os.Build#getRadioVersion"
---

# `Build.radioVersion` static property

The **`Build.radioVersion`** static property is the version of the radio firmware. The radio (baseband) is the part of the phone's hardware that handles calls and the mobile network, and the firmware is the program that runs on it.

## Value

A string, or `null`.

- Readable: yes. Every read asks the system.
- Writable: no. Assigning to it throws `TypeError`.
- `null`: not known yet (the radio hasn't started), or this device has no radio. Once the radio has started, a later read may have a value; there is no change notification.

## Examples

```js
console.log(Build.radioVersion ?? 'Radio version unknown');
```

**Result**: The console prints the version of the radio firmware; when it is not known, it prints `Radio version unknown`.

## Corresponding Android API

`Build.getRadioVersion()`, a static method in Java; here it is a property that calls it on every read. When Java gives an empty string, it is also `null` here.

## See also

- [`Build.BOOTLOADER`](bootloader.md): the version of the bootloader
- [`Build`](../build.md)
