---
type: reference
native: "-[UIPasteboard valueForPasteboardType:]"
---

# `UIPasteboard`: `valueForPasteboardType()` method

The **`valueForPasteboardType()`** method fetches the value of one type from the first item.

## Syntax

```
valueForPasteboardType(type)
```

### Parameters

**`type`**

A type identifier, a string. A value that is not a string is converted with `String()`.

### Return value

The value of that representation; see [How values map](../ui-pasteboard.md#how-values-map): a string, a number, a boolean, a `Date`, a `Blob`, an array, a plain object, a `URL` object, a `UIImage`, a `UIColor`, or an `NSAttributedString`. When the first item does not have this type, it is `null`.

### Exceptions

None.

## Description

- Only the first item is covered. For other items, use [`valuesForPasteboardType()`](valuesforpasteboardtype.md).
- When the content comes from another app, a system prompt appears, and the line does not return until the user responds. See [The system prompt when reading](../ui-pasteboard.md#the-system-prompt-when-reading).

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.items = [{ 'public.utf8-plain-text': 'three' }];
console.log(scratch.valueForPasteboardType('public.utf8-plain-text'));
console.log(scratch.valueForPasteboardType('com.example.none'));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**Result**: First prints `three`, then prints `null`.

## Corresponding iOS API

`-[UIPasteboard valueForPasteboardType:]`.

## See also

- [`setValue()`](setvalue.md)
- [`dataForPasteboardType()`](dataforpasteboardtype.md): fetches the raw bytes
