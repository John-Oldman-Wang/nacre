---
type: reference
---

# `Session`: `isPersistent()` method

The **`isPersistent()`** method tells whether this partition's data is still there after the app restarts.

## Syntax

```
isPersistent()
```

### Parameters

None.

### Return value

A boolean, always `true`: partitions are all stored on the phone, not only in memory.

### Exceptions

None.

## Examples

```js
console.log(session.defaultSession.isPersistent(), session.fromPartition('persist:shop').isPersistent());
```

**Result**: The console prints `true true`.

## Corresponding Android API

There is no corresponding Android API: the system's partitions are all stored on the phone. The style follows Electron's `ses.isPersistent()`.

## See also

- [`Session`](../session.md)
- [`session.fromPartition()`](frompartition.md)
