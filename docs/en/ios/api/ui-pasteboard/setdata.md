---
type: reference
native: "-[UIPasteboard setData:forPasteboardType:]"
---

# `UIPasteboard`: `setData()` method

The **`setData()`** method puts a piece of binary data under one type, replacing all the existing content of the clipboard.

## Syntax

```
setData(data, { forPasteboardType })
```

### Parameters

**`data`**

A [`Blob`](../blob.md). Its bytes are what is put; the `Blob`'s own `type` has no effect.

**`options.forPasteboardType`**

A type identifier, a string, required. It states the format of the bytes, such as `'public.png'`. A value that is not a string is converted with `String()`.

### Return value

None (`undefined`).

### Exceptions

On an invalid write, the clipboard does not change.

**`TypeError`**

- `data` is not a `Blob`: `setData needs a Blob, got an object`. Wrap an `ArrayBuffer` or `Uint8Array` first as `new Blob([bytes])`.
- `forPasteboardType` not passed: `setData: options.forPasteboardType is required`.

## Description

- Afterward the clipboard holds only one item, and that item has only this one representation.
- The system does not check whether the bytes match the type.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.setData(new Blob([Uint8Array.of(9, 8, 7)]), { forPasteboardType: 'com.example.bin' });
const data = scratch.dataForPasteboardType('com.example.bin');
if (data !== null) {
  console.log(data.size);
}
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: Prints `3`.

## Corresponding iOS API

`-[UIPasteboard setData:forPasteboardType:]`. In ObjC it is `NSData`; here it is a `Blob`.

## See also

- [`dataForPasteboardType()`](dataforpasteboardtype.md): reads it back
